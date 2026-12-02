#!/usr/bin/env python3
"""Copies the finished Hisab Pro site into the Android WebView assets."""
import argparse
import shutil
from pathlib import Path


def prepare(site: Path, android: Path) -> Path:
    site = site.resolve()
    android = android.resolve()
    if not (site / 'index.html').is_file():
        raise ValueError('Build the website first: index.html is missing')
    # AssetsPathHandler removes the '/app/' URL prefix, so load from assets/ root.
    dest = android / 'app' / 'src' / 'main' / 'assets'
    if dest.exists():
        shutil.rmtree(dest)
    shutil.copytree(site, dest)
    return dest


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--site', type=Path, default=Path('dist'))
    parser.add_argument('--android', type=Path, default=Path('android'))
    args = parser.parse_args()
    print('Prepared Android assets:', prepare(args.site, args.android))
