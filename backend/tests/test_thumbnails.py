from io import BytesIO
from pathlib import Path

from PIL import Image

from downloaded import preview_png, write_file
from megascans_browser.core.thumbnails import THUMBNAIL_SIZE, make_thumbnail


def test_make_thumbnail_returns_a_png(tmp_path: Path) -> None:
    path = tmp_path / "wlrvaf3_Preview.png"
    write_file(path, preview_png())

    image = Image.open(BytesIO(make_thumbnail(path)))

    assert image.format == "PNG"


def test_make_thumbnail_fits_inside_the_box(tmp_path: Path) -> None:
    path = tmp_path / "wlrvaf3_Preview.png"
    write_file(path, preview_png())

    image = Image.open(BytesIO(make_thumbnail(path)))

    assert max(image.size) == THUMBNAIL_SIZE
    assert image.size == (THUMBNAIL_SIZE, round(THUMBNAIL_SIZE * 400 / 600))


def test_make_thumbnail_does_not_enlarge_a_small_preview(tmp_path: Path) -> None:
    path = tmp_path / "small_Preview.png"
    buffer = BytesIO()
    Image.new("RGB", (40, 20), (1, 2, 3)).save(buffer, format="PNG")
    write_file(path, buffer.getvalue())

    assert Image.open(BytesIO(make_thumbnail(path))).size == (40, 20)


def test_make_thumbnail_keeps_transparent_areas_transparent(tmp_path: Path) -> None:
    # 3d・3dplantのプレビューは、透過部分の下に白や黒などの色が残っている。
    path = tmp_path / "xiwcfassc_Preview.png"
    source = Image.new("RGBA", (40, 20), (255, 255, 255, 0))
    source.paste((200, 100, 50, 255), (0, 0, 20, 20))
    buffer = BytesIO()
    source.save(buffer, format="PNG")
    write_file(path, buffer.getvalue())

    image = Image.open(BytesIO(make_thumbnail(path)))

    assert image.mode == "RGBA"
    assert image.getpixel((5, 10)) == (200, 100, 50, 255)
    assert image.getpixel((35, 10))[3] == 0


def test_make_thumbnail_does_not_bleed_hidden_colors_into_the_edge(tmp_path: Path) -> None:
    # 透過部分の白が、縮小したときに不透明な部分の縁へ混ざらないこと。
    path = tmp_path / "wfypejzha_Preview.png"
    source = Image.new("RGBA", (800, 400), (255, 255, 255, 0))
    source.paste((0, 0, 0, 255), (0, 0, 400, 400))
    buffer = BytesIO()
    source.save(buffer, format="PNG")
    write_file(path, buffer.getvalue())

    image = Image.open(BytesIO(make_thumbnail(path, size=80)))

    for x in range(image.width):
        red, green, blue, alpha = image.getpixel((x, 20))
        if alpha > 0:
            assert max(red, green, blue) < 16


def test_make_thumbnail_returns_none_for_a_missing_file(tmp_path: Path) -> None:
    assert make_thumbnail(tmp_path / "missing.png") is None


def test_make_thumbnail_returns_none_for_a_broken_file(tmp_path: Path) -> None:
    path = tmp_path / "broken_Preview.png"
    write_file(path, b"not an image")

    assert make_thumbnail(path) is None


def test_make_thumbnail_does_not_touch_the_source(tmp_path: Path) -> None:
    path = tmp_path / "wlrvaf3_Preview.png"
    original = preview_png()
    write_file(path, original)

    make_thumbnail(path)

    assert path.read_bytes() == original
