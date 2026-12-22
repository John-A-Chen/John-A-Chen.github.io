"""Cut the white backdrop off the CAD renders so they can sit on a project's colour.

Run from the repository root after adding a render to a project's cad/ folder:
    python tools/cad-renders/cutouts.py
Reads  assets/images/projects/<slug>/cad/*  and writes  assets/images/cut/<slug>/*.webp
"""
from multiprocessing import Pool
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageFilter
from scipy import ndimage

ROOT = Path("assets/images")
WHITE_PARTS = {"assembled-he2-iso"}


def cut(source, target, pad=24):
    image = Image.open(source).convert("RGB")
    w, h = image.size
    r, g, b = image.split()
    light = image.convert("L")
    spread = ImageChops.subtract(ImageChops.lighter(ImageChops.lighter(r, g), b), ImageChops.darker(ImageChops.darker(r, g), b))
    backdrop = (np.asarray(light) >= 208) & (np.asarray(spread) <= 28)
    # Backdrop that touches the edge of the picture.
    regions, _ = ndimage.label(backdrop)
    edge = np.unique(np.concatenate([regions[0], regions[-1], regions[:, 0], regions[:, -1]]))
    clear = set(edge[edge > 0])
    # Holes right through a part show bright backdrop too. Plates that really are white stay.
    if source.stem not in WHITE_PARTS:
        ids = np.arange(1, regions.max() + 1)
        size = ndimage.sum_labels(backdrop, regions, ids)
        shade = ndimage.mean(np.asarray(light), regions, ids)
        clear |= set(ids[(size > 60) & (shade > 226)])
    solid = ~np.isin(regions, list(clear))
    # The soft grey shadow on the floor becomes see-through black, so it darkens
    # whatever colour it lands on instead of leaving a pale rim.
    tone = np.asarray(light).astype(float)
    slope = ndimage.gaussian_gradient_magnitude(tone, 1)
    floor = (np.asarray(spread) <= 14) & (tone >= 90) & (slope < 9)
    floor = ndimage.binary_opening(floor & solid, iterations=3) | ~solid
    areas, _ = ndimage.label(floor)
    reach = np.unique(areas[~solid])
    shadow = np.isin(areas, reach[reach > 0]) & solid
    shadow = ndimage.binary_dilation(shadow, iterations=3) & solid & (np.asarray(spread) <= 14) & (tone >= 90) | shadow
    part = Image.fromarray(((solid & ~shadow) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    dark = np.where(shadow, np.clip((244 - tone) / 244, 0, 1) * 0.8, 0)
    dark = ndimage.gaussian_filter(dark, 1.5)
    cover = np.asarray(part) / 255
    total = cover + dark * (1 - cover)
    colour = np.asarray(image) * (cover / np.maximum(total, 1e-6))[..., None]
    image = Image.fromarray(colour.astype("uint8"))
    alpha = Image.fromarray((total * 255).astype("uint8"))
    box = alpha.point(lambda v: 255 if v > 40 else 0).getbbox()
    image.putalpha(alpha)
    image = image.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad)))
    image.thumbnail((1100, 1100))
    target.parent.mkdir(parents=True, exist_ok=True)
    image.save(target, quality=86, method=4)


if __name__ == "__main__":
    jobs = [
        (source, ROOT / "cut" / source.parts[-3] / f"{source.stem}.webp")
        for source in sorted(ROOT.glob("projects/*/cad/*"))
        if source.parts[-3] != "warman-attempts"
    ]
    with Pool(4) as pool:
        pool.starmap(cut, jobs)
