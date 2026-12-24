"""アプリのアイコンを作る。`icon.svg`、`icon.png`、`icon.ico` を書き出す。

画面のブランドマーク（`icons.tsx` の `BrandIcon`）と同じ、4枚のタイルで
「アセットの一覧」を表す。色は `styles.css` の `--accent` に合わせる。

backendの仮想環境で動かす（Pillowが要る）。

    cd backend
    uv run python ../app/assets/make-icon.py
"""

from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

HERE = Path(__file__).parent

#: 基準の一辺。この大きさで描いてから縮小する。
BASE = 256

#: 縁をなめらかにするための拡大率。
SUPERSAMPLE = 4

#: 地色。`--accent` (#1fa3e8) を上下に振ったもの。
TOP_COLOR = (74, 184, 242)
BOTTOM_COLOR = (22, 137, 207)

#: タイルの色。`--text-strong`。
TILE_COLOR = (255, 255, 255)

#: 角丸の半径、タイルの余白、タイル同士の間隔。BASE に対する値。
CORNER_RADIUS = 56
MARGIN = 48
GAP = 16

#: `.ico` に入れる大きさ。
ICO_SIZES = (16, 24, 32, 48, 64, 128, 256)

TILE_SIZE = (BASE - MARGIN * 2 - GAP) // 2
TILE_RADIUS = 12


def _tiles() -> list[tuple[int, int, int, int]]:
    """4枚のタイルの座標。左上から右下へ。"""
    offsets = (MARGIN, MARGIN + TILE_SIZE + GAP)
    return [(x, y, x + TILE_SIZE, y + TILE_SIZE) for y in offsets for x in offsets]


def _background(size: int) -> Image.Image:
    """上から下へのグラデーション。"""
    gradient = Image.new("RGB", (1, size))
    pixels = gradient.load()
    assert pixels is not None
    for y in range(size):
        ratio = y / (size - 1)
        pixels[0, y] = tuple(
            round(top + (bottom - top) * ratio)
            for top, bottom in zip(TOP_COLOR, BOTTOM_COLOR, strict=True)
        )
    return gradient.resize((size, size))


def render(size: int = BASE) -> Image.Image:
    """アイコンを1枚描く。縁をなめらかにするため、拡大して描いてから縮小する。"""
    scale = size * SUPERSAMPLE / BASE
    large = round(BASE * scale)

    mask = Image.new("L", (large, large), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, large - 1, large - 1), radius=round(CORNER_RADIUS * scale), fill=255
    )

    icon = Image.new("RGBA", (large, large), (0, 0, 0, 0))
    icon.paste(_background(large), (0, 0), mask)

    draw = ImageDraw.Draw(icon)
    for left, top, right, bottom in _tiles():
        draw.rounded_rectangle(
            (
                round(left * scale),
                round(top * scale),
                round(right * scale) - 1,
                round(bottom * scale) - 1,
            ),
            radius=round(TILE_RADIUS * scale),
            fill=(*TILE_COLOR, 255),
        )

    return icon.resize((size, size), Image.Resampling.LANCZOS)


def svg() -> str:
    """同じ形のSVG。ドキュメントやWeb用。"""
    rects = "\n".join(
        f'  <rect x="{left}" y="{top}" width="{TILE_SIZE}" height="{TILE_SIZE}"'
        f' rx="{TILE_RADIUS}" fill="rgb{TILE_COLOR}" />'
        for left, top, _, _ in _tiles()
    )
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {BASE} {BASE}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="rgb{TOP_COLOR}" />
      <stop offset="1" stop-color="rgb{BOTTOM_COLOR}" />
    </linearGradient>
  </defs>
  <rect width="{BASE}" height="{BASE}" rx="{CORNER_RADIUS}" fill="url(#bg)" />
{rects}
</svg>
"""


def main() -> None:
    base = render(BASE)
    base.save(HERE / "icon.png", format="PNG", optimize=True)
    base.save(
        HERE / "icon.ico",
        format="ICO",
        sizes=[(size, size) for size in ICO_SIZES],
    )
    (HERE / "icon.svg").write_text(svg(), encoding="utf-8")
    print(f"wrote icon.png, icon.ico ({', '.join(map(str, ICO_SIZES))}), icon.svg in {HERE}")


if __name__ == "__main__":
    main()
