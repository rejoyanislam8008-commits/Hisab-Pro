"""Fast offline checks run for every manual Hisab Pro build."""
import importlib.util
import tempfile
import unittest
import zipfile
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'scripts' / 'build_site.py'
spec = importlib.util.spec_from_file_location('hisab_build_site', SCRIPT)
build_site = importlib.util.module_from_spec(spec)
spec.loader.exec_module(build_site)


class UpdateZipTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.repo = self.root / 'repo'
        self.repo.mkdir()
        (self.repo / 'assets').mkdir()
        for name in build_site.ROOT_FILES:
            (self.repo / name).write_text(f'original {name}', encoding='utf-8')
        (self.repo / 'assets' / 'icon.svg').write_text('icon', encoding='utf-8')
        (self.repo / 'updates').mkdir()
        self.dist = self.root / 'dist'

    def put_zip(self, name, files):
        target = self.repo / 'updates' / name
        with zipfile.ZipFile(target, 'w') as zf:
            for filename, data in files.items():
                zf.writestr(filename, data)
        return target

    def test_no_zip_keeps_original_app(self):
        patches = build_site.build(self.repo, self.dist)
        self.assertEqual(patches, [])
        self.assertEqual((self.dist / 'app.js').read_text(), 'original app.js')
        self.assertTrue((self.dist / '.nojekyll').exists())

    def test_patch_preserves_unmodified_files(self):
        self.put_zip('Hisab-Pro-Update-002.zip', {'app.js': 'updated script', 'assets/icon.svg': 'new-icon'})
        patches = build_site.build(self.repo, self.dist)
        self.assertEqual(patches, ['updates/Hisab-Pro-Update-002.zip'])
        self.assertEqual((self.dist / 'app.js').read_text(), 'updated script')
        self.assertEqual((self.dist / 'styles.css').read_text(), 'original styles.css')
        self.assertEqual((self.dist / 'assets/icon.svg').read_text(), 'new-icon')

    def test_wrapper_folder_works(self):
        self.put_zip('Hisab-Pro-Update-003.zip', {'release/index.html': 'new home', 'release/app.js': 'new js'})
        build_site.build(self.repo, self.dist)
        self.assertEqual((self.dist / 'index.html').read_text(), 'new home')
        self.assertEqual((self.dist / 'app.js').read_text(), 'new js')

    def test_multi_zip_latest_overrides_older(self):
        self.put_zip('Hisab-Pro-Update-002.zip', {'app.js': 'version 2'})
        self.put_zip('Hisab-Pro-Update-003.zip', {'app.js': 'version 3'})
        build_site.build(self.repo, self.dist)
        self.assertEqual((self.dist / 'app.js').read_text(), 'version 3')

    def test_blocks_path_traversal(self):
        self.put_zip('bad.zip', {'../malicious.js': 'alert(1)'})
        with self.assertRaises(ValueError):
            build_site.build(self.repo, self.dist)
        self.assertFalse((self.root / 'malicious.js').exists())

    def test_blocks_updating_workflow_or_android_source(self):
        self.put_zip('bad.zip', {'.github/workflows/new.yml': 'danger'})
        with self.assertRaises(ValueError):
            build_site.build(self.repo, self.dist)

    def test_rejects_non_site_files(self):
        self.put_zip('bad.zip', {'readme.md': 'not part of app'})
        with self.assertRaises(ValueError):
            build_site.build(self.repo, self.dist)

    def test_failed_zip_does_not_overwrite_original_repo(self):
        self.put_zip('bad.zip', {'../app.js': 'evil'})
        with self.assertRaises(ValueError):
            build_site.build(self.repo, self.dist)
        self.assertEqual((self.repo / 'app.js').read_text(), 'original app.js')


if __name__ == '__main__':
    unittest.main()
