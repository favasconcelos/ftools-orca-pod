#!/usr/bin/env python3
"""Place Pod panel captures on 1600x1000 ftools-branded canvases for the store listing.

Usage: scripts/compose-store-images.py
Reads .orca/shots/*.png (see docs/store-listing.md) and writes images/cover.png and
images/screenshot-*.png. Needs rsvg-convert (brew install librsvg).
"""

import base64
import struct
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / '.orca' / 'shots'
BRAND = ROOT / '.github' / 'brand'
OUT = ROOT / 'images'

W, H = 1600, 1000
MARGIN = 120
FONT = "'JetBrains Mono', 'SF Mono', Menlo, monospace"
BLACK, BONE, GREY = '#000000', '#DBDBDC', '#8B8B8D'

THEMES = {
    'dark': {'bg': BLACK, 'fg': BONE, 'sub': GREY, 'glyph': 'ftools-glyph-on-dark.svg', 'line': '#2A2A2B'},
    'light': {'bg': BONE, 'fg': BLACK, 'sub': BLACK, 'glyph': 'ftools-glyph-on-light.svg', 'line': '#B4B4B6'},
}

# name, capture, theme, headline lines, sub lines
SCREENSHOTS = [
    ('screenshot-overview', 'all-dark', 'dark', ['Every agent,', 'one list.'], ['Needs you, Running and Done,', 'grouped by project.']),
    ('screenshot-needs-you', 'needs-dark', 'dark', ['See what needs', 'you first.'], ['Blocked and waiting agents', 'are one tab away.']),
    ('screenshot-light', 'all-light', 'light', ['Follows your', 'Orca theme.'], ['Light or dark, the panel', 'matches the rest of Orca.']),
    ('screenshot-running', 'running-light', 'light', ['Narrow it', 'down.'], ['One tab per state; your', 'choice is remembered.']),
]


def data_uri(path: Path, mime: str) -> str:
    return f'data:{mime};base64,' + base64.b64encode(path.read_bytes()).decode()


def png_size(path: Path) -> tuple[int, int]:
    with path.open('rb') as f:
        head = f.read(24)
    return struct.unpack('>II', head[16:24])


def text_lines(lines: list[str], x: int, y: int, size: int, step: int, fill: str, weight: int) -> str:
    return ''.join(
        f'<text x="{x}" y="{y + i * step}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" fill="{fill}">{line}</text>'
        for i, line in enumerate(lines)
    )


def canvas(theme: str, capture: str, head: list[str], sub: list[str], head_size: int, glyph_w: int) -> str:
    t = THEMES[theme]
    shot = SHOTS / f'{capture}.png'
    sw, sh = png_size(shot)
    px, py = W - MARGIN - sw, (H - sh) // 2
    glyph_h = round(glyph_w * 600 / 1164)
    gy = MARGIN
    head_y = 420
    sub_y = head_y + (len(head) - 1) * round(head_size * 1.25) + 90
    return f'''<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}">
  <rect width="{W}" height="{H}" fill="{t['bg']}"/>
  <image x="{MARGIN}" y="{gy}" width="{glyph_w}" height="{glyph_h}" xlink:href="{data_uri(BRAND / t['glyph'], 'image/svg+xml')}"/>
  {text_lines(head, MARGIN, head_y, head_size, round(head_size * 1.25), t['fg'], 700)}
  {text_lines(sub, MARGIN, sub_y, 30, 44, t['sub'], 400)}
  <clipPath id="panel"><rect x="{px}" y="{py}" width="{sw}" height="{sh}" rx="12"/></clipPath>
  <image x="{px}" y="{py}" width="{sw}" height="{sh}" clip-path="url(#panel)" xlink:href="{data_uri(shot, 'image/png')}"/>
  <rect x="{px + .5}" y="{py + .5}" width="{sw - 1}" height="{sh - 1}" rx="12" fill="none" stroke="{t['line']}" stroke-width="1"/>
</svg>
'''


def render(svg: str, out: Path) -> None:
    subprocess.run(['rsvg-convert', '-w', str(W), '-h', str(H), '-o', str(out)], input=svg.encode(), check=True)
    print(f'{out.relative_to(ROOT)}  {out.stat().st_size // 1024} KB')


def main() -> None:
    OUT.mkdir(exist_ok=True)
    for name, capture, theme, head, sub in SCREENSHOTS:
        render(canvas(theme, capture, head, sub, 64, 150), OUT / f'{name}.png')
    render(
        canvas('dark', 'all-dark', ['pod'], ['Every running agent,', 'one right-sidebar panel.'], 150, 220),
        OUT / 'cover.png',
    )


if __name__ == '__main__':
    try:
        main()
    except FileNotFoundError as error:
        sys.exit(f'Missing input: {error.filename}. Capture the panels first (docs/store-listing.md).')
