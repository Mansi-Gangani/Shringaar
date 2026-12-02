"""Derive web variants of the official logo. The artwork is never redrawn or rescaled
non-uniformly: only the flat champagne backdrop is keyed out and empty margins trimmed."""
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent / "public" / "images"
src = np.asarray(Image.open(root / "shringaar-logo-original.png").convert("RGB")).astype(float)
bg = src[5, 5]
dist = np.sqrt(((src - bg) ** 2).sum(axis=2))
alpha = np.clip((dist - 6) / 30, 0, 1)
safe = np.maximum(alpha, 1e-3)[..., None]
rgb = np.clip((src - bg * (1 - safe)) / safe, 0, 255)
out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
box = out.getchannel("A").point(lambda a: 255 if a > 20 else 0).getbbox()
pad = 24
out = out.crop((box[0] - pad, box[1] - pad, box[2] + pad, box[3] + pad))
out.resize((900, round(900 * out.height / out.width)), Image.LANCZOS).save(root / "shringaar-logo.png", optimize=True)
icon = Image.new("RGBA", (256, 256), tuple(int(v) for v in bg) + (255,))
mark = out.copy()
mark.thumbnail((236, 236), Image.LANCZOS)
icon.alpha_composite(mark, ((256 - mark.width) // 2, (256 - mark.height) // 2))
icon.save(root / "favicon.png", optimize=True)
print(out.size)
