#!/usr/bin/env python3
"""Build GitHub Pages output from the original app and update ZIPs.

Each ZIP is a patch: only files inside the ZIP are replaced. Earlier patches
remain applied in Git history order, so uploading one new ZIP is enough.
No third-party packages or arbitrary code execution are required.
"""

from __future__ import annotations

import argparse
import json
import shutil
import stat
import subprocess
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath

ROOT_FILES = ("index.html", "styles.css", "app.js", "sw.js", "manifest.webmanifest")
ALLOWED_EXT = {
    ".html", ".htm", ".js", ".mjs", ".css", ".json", ".webmanifest",
    ".svg", ".png", ".jpg", ".jpeg", ".webp", ".ico", ".gif",
    ".woff", ".woff2", ".ttf", ".wasm", ".txt", ".map",
}
MAX_ZIP_FILE_COUNT = 1200
MAX_TOTAL_BYTES = 70 * 1024 * 1024
MAX_FILE_BYTES = 20 * 1024 * 1024
MAX_ZIP_BYTES = 25 * 1024 * 1024


def apply_base(repo: Path, dest: Path) -> None:
    dest.mkdir(parents=True, exist_ok=True)
    for name in ROOT_FILES:
        source = repo / name
        if not source.is_file():
            raise ValueError(f"Missing original app file: {name}")
        shutil.copy2(source, dest / name)
    assets = repo / "assets"
    if not assets.is_dir():
        raise ValueError("Missing assets directory")
    for path in assets.rglob("*"):
        if path.is_symlink():
            raise ValueError("Symlinks are not permitted in assets")
        if path.is_file():
            target = dest / path.relative_to(repo)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(path, target)


def update_paths(repo: Path) -> list[Path]:
    """Order updates from oldest to newest by their last Git change.

    New names can be used for every upload. If a file name is reused, its last
    committed change determines its new priority. This works for web uploads.
    """
    folder = repo / "updates"
    if not folder.exists():
        return []
    known = {p.relative_to(repo).as_posix(): p for p in folder.rglob("*")
             if p.is_file() and p.suffix.lower() == ".zip"}
    ordered: list[str] = []
    result = subprocess.run(
        ["git", "log", "--reverse", "--name-only", "--format=", "--", "updates"],
        cwd=repo, text=True, capture_output=True, check=False,
    )
    if result.returncode == 0:
        for line in result.stdout.splitlines():
            key = line.strip().replace("\\", "/")
            if key in known:
                if key in ordered:
                    ordered.remove(key)
                ordered.append(key)
    # Support local manual tests and an initial commit without history.
    ordered.extend(sorted(set(known) - set(ordered)))
    return [known[key] for key in ordered]


def normalized_entries(zf: zipfile.ZipFile) -> tuple[list[tuple[zipfile.ZipInfo, PurePosixPath]], int]:
    entries: list[tuple[zipfile.ZipInfo, PurePosixPath]] = []
    total = 0
    for info in zf.infolist():
        if info.is_dir():
            continue
        if len(entries) >= MAX_ZIP_FILE_COUNT:
            raise ValueError("Update ZIP has too many files")
        # Standard Zip files should use '/' only; block any ambiguous names.
        raw = info.filename
        if (not raw or raw.startswith(("/", "\\")) or "\\" in raw or "\x00" in raw):
            raise ValueError(f"Unsafe ZIP filename: {raw!r}")
        name = PurePosixPath(raw)
        if (".." in name.parts or "." in name.parts or ":" in raw
                or any(part.startswith(".") for part in name.parts)):
            raise ValueError(f"Unsafe ZIP filename: {raw!r}")
        if any(part == "__MACOSX" for part in name.parts) or name.name == ".DS_Store":
            continue
        filetype = (info.external_attr >> 16) & 0o170000
        if filetype == stat.S_IFLNK:
            raise ValueError(f"Symlinks are not supported: {raw}")
        if info.file_size > MAX_FILE_BYTES:
            raise ValueError(f"File is too big for a website: {raw}")
        total += info.file_size
        if total > MAX_TOTAL_BYTES:
            raise ValueError("Uncompressed ZIP is too large")
        entries.append((info, name))

    # Accept update ZIPs created by compressing a single project directory.
    # Only strip the wrapper when that directory contains its own index.html.
    if entries:
        roots = {name.parts[0] for _, name in entries}
        if len(roots) == 1:
            prefix = next(iter(roots))
            if any(name.as_posix() == f"{prefix}/index.html" for _, name in entries):
                entries = [(info, PurePosixPath(*name.parts[1:])) for info, name in entries]

    for _, path in entries:
        if not path.parts or path.suffix.lower() not in ALLOWED_EXT:
            raise ValueError(f"Unsupported file in update ZIP: {path}")
        if any(part.startswith(".") for part in path.parts):
            raise ValueError(f"Hidden files are not allowed: {path}")
        if path.parts[0].lower() in {"updates", "scripts", "dist", "tests", "node_modules"}:
            raise ValueError(f"This ZIP contains non-app files: {path}")
    return entries, total


def apply_zip(path: Path, dest: Path) -> tuple[int, int]:
    if path.stat().st_size > MAX_ZIP_BYTES:
        raise ValueError(f"Update ZIP must be below 25 MB: {path.name}")
    try:
        with zipfile.ZipFile(path) as zf:
            corrupt = zf.testzip()
            if corrupt:
                raise ValueError(f"ZIP checksum failed on {corrupt}")
            entries, total = normalized_entries(zf)
            if not entries:
                raise ValueError("Update ZIP contains no website files")
            for info, name in entries:
                target = dest.joinpath(*name.parts)
                target.parent.mkdir(parents=True, exist_ok=True)
                with zf.open(info) as source, target.open("wb") as output:
                    shutil.copyfileobj(source, output)
        return len(entries), total
    except zipfile.BadZipFile as exc:
        raise ValueError(f"Not a valid ZIP: {path.name}") from exc


def build(repo: Path, output: Path) -> list[str]:
    repo = repo.resolve()
    output = output.resolve()
    if output == repo or repo in output.parents and output.parts[-1] in ROOT_FILES:
        raise ValueError("Choose a separate output folder")
    if output.exists():
        shutil.rmtree(output)
    apply_base(repo, output)
    applied = []
    for path in update_paths(repo):
        count, size = apply_zip(path, output)
        applied.append(path.relative_to(repo).as_posix())
        print(f"Applied {path.name}: {count} file(s), {size:,} uncompressed bytes")
    if not (output / "index.html").is_file():
        raise ValueError("Final website is missing index.html")
    (output / ".nojekyll").touch()
    (output / "build-info.json").write_text(
        json.dumps({
            "product": "Hisab Pro",
            "published_at_utc": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            "applied_update_zips": applied,
        }, ensure_ascii=False, indent=2), encoding="utf-8",
    )
    print(f"Built Hisab Pro website: {output} (updates: {len(applied)})")
    return applied


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=Path("."))
    parser.add_argument("--output", type=Path, default=Path("dist"))
    args = parser.parse_args()
    try:
        build(args.repo, args.output)
    except (ValueError, OSError) as exc:
        print(f"Update failed safely: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
