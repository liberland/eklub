#!/usr/bin/env python3
"""Bundle the site into one self-contained HTML file: dist/eklub.html.

Every stylesheet, script, font and image is inlined, so the file opens offline
by double-click and can be sent to anyone as a single attachment. The website
itself does not need this; it is served straight from the source files.

Reads index.html and everything it refers to in assets/, writes dist/eklub.html.
Fails if a file is missing or if a link to assets/ is left over.
Usage: python3 build.py
"""
import base64
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent
OUTPUT = ROOT / 'dist' / 'eklub.html'

# File types that can be embedded. Any other type stops the build with a KeyError.
MIME = {
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.webp': 'image/webp',
}


def main():
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    html = remove_preloads(html)
    html = inline_styles(html)
    html = inline_scripts(html)
    html = inline_images(html)
    check_nothing_left(html)
    write_bundle(html)


# ---------- Steps ----------

def remove_preloads(html):
    """Drop <link rel="preload">: with everything in one file there is nothing to load early."""
    return re.sub(r'<link rel="preload"[^>]*>\n', '', html)


def inline_styles(html):
    """Replace each stylesheet link with a <style> holding the file and its fonts."""
    return re.sub(
        r'<link rel="stylesheet" href="([^"]+)">',
        lambda match: f'<style>\n{read_css(ROOT / match.group(1))}</style>',
        html)


def inline_scripts(html):
    """Replace each <script src> with the script itself, in the same place and order."""
    return re.sub(
        r'<script src="([^"]+)"></script>',
        lambda match: f'<script>\n{(ROOT / match.group(1)).read_text(encoding="utf-8")}</script>',
        html)


def inline_images(html):
    """Embed the images, including the favicon, which is a link with href."""
    return re.sub(
        r'(src|href)="(assets/img/[^"]+)"',
        lambda match: f'{match.group(1)}="{data_uri(ROOT / match.group(2))}"',
        html)


def check_nothing_left(html):
    """Stop if the bundle still points to a file, because that file would be missing offline."""
    assert 'assets/' not in html, 'unresolved asset reference'


def write_bundle(html):
    OUTPUT.parent.mkdir(exist_ok=True)
    OUTPUT.write_text(html, encoding='utf-8')
    print(f'{OUTPUT.relative_to(ROOT)}  {OUTPUT.stat().st_size / 1024:.0f} kB')


# ---------- Shared helpers ----------

def data_uri(path):
    """Return the file as a data: address, which carries its whole content."""
    return f'data:{MIME[path.suffix]};base64,' + base64.b64encode(path.read_bytes()).decode()


def read_css(path):
    """Return a stylesheet with its url("../...") files embedded.

    Those addresses are relative to the stylesheet, not to index.html. Drawings already
    written as data: in the CSS do not start with ../ and stay as they are.
    """
    return re.sub(
        r'url\("(\.\./[^"]+)"\)',
        lambda match: f'url("{data_uri((path.parent / match.group(1)).resolve())}")',
        path.read_text(encoding='utf-8'))


if __name__ == '__main__':
    main()
