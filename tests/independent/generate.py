"""Redraw the original judge fixtures with Pillow 13. No data download is needed."""
import gzip
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).parent
SIZE = (620, 360)
SCALE = 3
LEFT, TOP, RIGHT, BOTTOM = 72, 38, 575, 300
TEAL = "#267d8e"


def signal(t):
    return 6 + 10 * math.sin(2 * math.pi * (t + 0.07)) + 8 * t


def x_pixel(t):
    return LEFT + t * (RIGHT - LEFT)


def y_pixel(value):
    return BOTTOM - (value + 10) / 40 * (BOTTOM - TOP)


def draw_chart(name):
    sheet = Image.new("RGB", tuple(n * SCALE for n in SIZE), "white")
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=10 * SCALE)

    def line(points, color, width=1):
        pixels = [(round(x * SCALE), round(y * SCALE)) for x, y in points]
        draw.line(pixels, fill=color, width=round(width * SCALE))

    def label(x, y, text):
        draw.text((x * SCALE, y * SCALE), text, fill="#303b42", font=font)

    label(72, 8, "Sensor B / reading")
    for i in range(5):
        value = -10 + 10 * i
        line([(LEFT, y_pixel(value)), (RIGHT, y_pixel(value))], "#d7dcd9")
        label(36, y_pixel(value) - 5, str(value))
    for i in range(5):
        t = i / 4
        line([(x_pixel(t), TOP), (x_pixel(t), BOTTOM)], "#e3e6e8")
        label(x_pixel(t) - 4, BOTTOM + 8, str(round(-4 + 16 * t)))
    line([(LEFT, TOP), (LEFT, BOTTOM), (RIGHT, BOTTOM)], "#23313f", 1.5)
    if name != "blank":
        points = [(x_pixel(i / 1000), y_pixel(signal(i / 1000))) for i in range(1001)]
        line(points, TEAL, 2.6)
    if name == "occluded":
        xy = (x_pixel(0.47), TOP + 1, x_pixel(0.53), BOTTOM - 1)
        draw.rectangle(tuple(round(v * SCALE) for v in xy), fill="white")

    display = sheet.resize(SIZE, Image.Resampling.LANCZOS)
    plot = display.convert("RGBA").crop((LEFT, TOP, RIGHT+1, BOTTOM+1))
    scaled = plot.resize((407, 211), Image.Resampling.LANCZOS)
    compressed = gzip.compress(scaled.tobytes(), mtime=0)
    (HERE / (name + ".rgba.gz")).write_bytes(compressed)


if __name__ == "__main__":
    for fixture in ("unseen", "occluded", "blank"):
        draw_chart(fixture)
