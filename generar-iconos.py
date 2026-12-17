"""Genera los iconos PNG de la PWA (solo Pillow)."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).parent / "icons"


def icono(tam: int) -> Image.Image:
    s = tam / 512
    img = Image.new("RGBA", (tam, tam), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    def r(box): return tuple(int(v * s) for v in box)
    d.rounded_rectangle(r((0, 0, 512, 512)), radius=int(112*s), fill="#e8437c")
    d.rounded_rectangle(r((84, 210, 428, 440)), radius=int(28*s), fill="#fff6f9")
    d.rounded_rectangle(r((84, 210, 428, 262)), radius=int(20*s), fill="#ffd166")
    d.rounded_rectangle(r((84, 316, 428, 358)), radius=int(16*s), fill="#ffd166")
    d.ellipse(r((160, 172, 352, 290)), fill="#fff6f9")
    d.ellipse(r((238, 98, 274, 134)), fill="#ffd166")
    d.ellipse(r((175, 127, 201, 153)), fill="#ffd166")
    d.ellipse(r((311, 127, 337, 153)), fill="#ffd166")
    return img


if __name__ == "__main__":
    for t in (192, 512):
        icono(t).save(OUT / f"icon-{t}.png")
        print(f"icons/icon-{t}.png")
