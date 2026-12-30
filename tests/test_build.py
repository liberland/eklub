"""Tests of build.py, which bundles the site into one file.

Run: python3 -m unittest discover tests
Each test works in a temporary folder, so the real dist/ is never touched.
"""
import contextlib
import io
import pathlib
import sys
import tempfile
import unittest
from unittest import mock

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))
import build  # noqa: E402  (needs the path above)


class BuildTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = pathlib.Path(folder.name)
        for name, value in (('ROOT', self.root), ('OUTPUT', self.root / 'dist' / 'eklub.html')):
            patch = mock.patch.object(build, name, value)
            patch.start()
            self.addCleanup(patch.stop)

    def write(self, name, text):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
        return path

    def run_main(self):
        with contextlib.redirect_stdout(io.StringIO()) as printed:
            build.main()
        return printed.getvalue()

    # ---------- Single steps ----------

    def test_file_becomes_data_address(self):
        # "abc" is YWJj in base64.
        self.assertEqual(build.data_uri(self.write('a.svg', 'abc')), 'data:image/svg+xml;base64,YWJj')

    def test_unknown_file_type_stops_the_build(self):
        # A guessed type could give a file that some browsers refuse to show.
        with self.assertRaises(KeyError):
            build.data_uri(self.write('a.gif', 'abc'))

    def test_font_address_is_relative_to_the_stylesheet(self):
        self.write('assets/fonts/f.woff2', 'abc')
        css = self.write('assets/css/fonts.css', 'src: url("../fonts/f.woff2")')

        self.assertEqual(build.read_css(css), 'src: url("data:font/woff2;base64,YWJj")')

    def test_drawing_already_inside_css_stays(self):
        css = self.write('assets/css/a.css', 'background: url("data:image/svg+xml,x")')

        self.assertEqual(build.read_css(css), 'background: url("data:image/svg+xml,x")')

    def test_preload_is_removed(self):
        html = '<link rel="preload" href="assets/fonts/f.woff2" as="font">\n<p>'

        self.assertEqual(build.remove_preloads(html), '<p>')

    def test_scripts_keep_their_order(self):
        # motion.js relies on main.js having run before it.
        self.write('assets/js/a.js', 'first')
        self.write('assets/js/b.js', 'second')

        html = build.inline_scripts('<script src="assets/js/a.js"></script><script src="assets/js/b.js"></script>')

        self.assertEqual(html, '<script>\nfirst</script><script>\nsecond</script>')

    def test_backslashes_in_a_script_survive(self):
        # Regular expression replacements can swallow "\n" and "\1", which would break the script.
        self.write('assets/js/a.js', r"join('\n') \1")

        self.assertIn(r"join('\n') \1", build.inline_scripts('<script src="assets/js/a.js"></script>'))

    def test_images_and_favicon_are_embedded_and_links_are_not(self):
        self.write('assets/img/a.svg', 'abc')

        html = build.inline_images('<link href="assets/img/a.svg"><img src="assets/img/a.svg"><a href="#kurzy">')

        self.assertEqual(html, '<link href="data:image/svg+xml;base64,YWJj">'
                               '<img src="data:image/svg+xml;base64,YWJj"><a href="#kurzy">')

    # ---------- Whole build ----------

    def test_whole_page_ends_up_in_one_file(self):
        self.write('assets/css/a.css', 'p{}')
        self.write('index.html', '<link rel="stylesheet" href="assets/css/a.css"><p>Žluťoučký</p>')

        printed = self.run_main()

        result = (self.root / 'dist' / 'eklub.html').read_text(encoding='utf-8')
        self.assertEqual(result, '<style>\np{}</style><p>Žluťoučký</p>')
        self.assertIn('eklub.html', printed)

    def test_leftover_reference_stops_the_build(self):
        # The file would be missing offline. Nothing must be written, or it could be sent out.
        self.write('index.html', '<video src="assets/video/a.mp4">')

        with self.assertRaises(AssertionError):
            self.run_main()

        self.assertFalse((self.root / 'dist').exists())

    def test_missing_file_stops_the_build(self):
        self.write('index.html', '<script src="assets/js/nothing.js"></script>')

        with self.assertRaises(FileNotFoundError):
            self.run_main()


class RealSiteTest(unittest.TestCase):
    def test_the_real_page_can_be_bundled(self):
        # Catches a comment or a new element in index.html that mentions a file the build misses.
        with tempfile.TemporaryDirectory() as folder:
            output = pathlib.Path(folder) / 'dist' / 'eklub.html'
            with mock.patch.object(build, 'write_bundle', lambda html: output.parent.mkdir() or output.write_text(html, encoding='utf-8')):
                build.main()

            self.assertGreater(output.stat().st_size, 500_000)


if __name__ == '__main__':
    unittest.main()
