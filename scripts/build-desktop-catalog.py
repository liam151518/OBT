#!/usr/bin/env python3
"""Replace the store catalog with the three Desktop product folders."""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path

from PIL import Image

HOME = Path.home()
ROOT = Path(__file__).resolve().parents[1]
SRC = HOME / "Desktop" / "OBT Product"
OUT_DIR = ROOT / "public" / "products"
DATA = ROOT / "src" / "data" / "products.ts"
MAX_DIM = 1200
QUALITY = 82

ACCENTS = {
    "Black": "#1a1a1a",
    "Grey": "#7a7a7e",
    "Beige": "#c8b89a",
    "Dark Grey": "#4a4a4e",
    "Light Grey": "#c8c5c0",
    "Light Blue": "#8ac4d8",
    "Royal Blue": "#3a5fb8",
}

COLOR_ALIASES = {
    "baige": "Beige",
    "beige": "Beige",
    "black": "Black",
    "grey": "Grey",
    "gray": "Grey",
    "dark grey": "Dark Grey",
    "dark gray": "Dark Grey",
    "grey light": "Light Grey",
    "light grey": "Light Grey",
    "light gray": "Light Grey",
    "light blue": "Light Blue",
    "royal blue": "Royal Blue",
}


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def view_rank(name: str) -> int:
    n = name.lower()
    if "front side" in n or re.search(r"\bside\b", n):
        return 1
    if "front" in n:
        return 0
    if "back" in n:
        return 2
    if "modle" in n or "model" in n:
        return 3
    return 4


def color_name(filename: str) -> str:
    stem = Path(filename).stem.lower()
    stem = stem.replace("modle", " ").replace("model", " ")
    stem = re.sub(r"\b(cap|front side view|front side|front|back|side)\b", " ", stem)
    stem = re.sub(r"[^a-z ]+", " ", stem)
    stem = re.sub(r"\s+", " ", stem).strip()
    if stem in COLOR_ALIASES:
        return COLOR_ALIASES[stem]
    raise SystemExit(f"Unrecognised color in {filename!r} -> {stem!r}")


def to_webp(src: Path, dest: Path) -> tuple[int, int]:
    with Image.open(src) as im:
        if im.mode != "RGBA":
            im = im.convert("RGBA")
        w, h = im.size
        longest = max(w, h)
        if longest > MAX_DIM:
            scale = MAX_DIM / longest
            w, h = max(1, round(w * scale)), max(1, round(h * scale))
            im = im.resize((w, h), Image.Resampling.LANCZOS)
        dest.parent.mkdir(parents=True, exist_ok=True)
        im.save(dest, format="WEBP", quality=QUALITY, method=6, alpha_quality=100, exact=True)
        return w, h


def collect(folder: Path, product_slug: str) -> dict[str, list[dict]]:
    groups: dict[str, list[tuple[int, Path]]] = {}
    for path in sorted(folder.iterdir()):
        if path.suffix.lower() != ".png" or path.name.startswith("."):
            continue
        color = color_name(path.name)
        groups.setdefault(color, []).append((view_rank(path.name), path))
    variants = {}
    for color, files in groups.items():
        images = []
        for index, (_, path) in enumerate(sorted(files, key=lambda item: (item[0], item[1].name.lower())), start=1):
            dest_name = f"{product_slug}-{slug(color)}-{index}.webp"
            width, height = to_webp(path, OUT_DIR / dest_name)
            images.append({"src": f"/products/{dest_name}", "width": width, "height": height})
        variants[color] = images
    return variants


def product(
    name: str,
    product_slug: str,
    code: str,
    category: str,
    sizes: list[str],
    variants: dict[str, list[dict]],
    color_order: list[str],
) -> dict:
    ordered = [color for color in color_order if color in variants]
    hero_color = ordered[0]
    hero = variants[hero_color][0]
    return {
        "slug": product_slug,
        "name": name,
        "productCode": code,
        "gender": "unisex",
        "category": category,
        "sizes": sizes,
        "variantCount": len(ordered),
        "representative": {
            "colorName": hero_color,
            "src": hero["src"],
            "width": hero["width"],
            "height": hero["height"],
        },
        "accent": ACCENTS[hero_color],
        "tapstitchUrl": "",
        "diskFolder": name,
        "aliasUsed": False,
        "variants": [
            {
                "colorName": color,
                "colorId": slug(color),
                "src": variants[color][0]["src"],
                "images": [image["src"] for image in variants[color]],
                "accent": ACCENTS[color],
            }
            for color in ordered
        ],
    }


def emit(products: list[dict]) -> str:
    body = json.dumps(products, indent=2)
    body = body.replace("true", "true").replace("false", "false")
    # JSON is valid TS for this object shape except quoted keys. Emit as a TS object via JSON
    # and keep the quotes; TypeScript accepts them.
    return f"""/**
 * Catalog of the three live One Body Temple products.
 * Photos: ~/Desktop/OBT Product. Rebuild with scripts/build-desktop-catalog.py.
 * Do not run scripts/generate-product-data.ts — that restores the old Tapstitch catalog.
 */

export type Gender = "female" | "male" | "unisex";

export type ProductVariant = {{
  colorName: string;
  colorId: string;
  src: string | null;
  images: string[];
  accent: string;
}};

export type Product = {{
  slug: string;
  name: string;
  productCode: string;
  gender: Gender;
  category: string;
  sizes: string[];
  variantCount: number;
  representative: {{
    colorName: string;
    src: string;
    width: number;
    height: number;
  }};
  accent: string;
  tapstitchUrl: string;
  diskFolder: string;
  aliasUsed: boolean;
  variants: ProductVariant[];
}};

export const PRODUCTS: Product[] = {body};

const BY_SLUG: Map<string, Product> = new Map(PRODUCTS.map((p) => [p.slug, p]));

export function getProductBySlug(slug: string): Product | undefined {{
  return BY_SLUG.get(slug);
}}

export function getProductsByGender(gender: "female" | "male"): Product[] {{
  return PRODUCTS.filter((product) => product.gender === gender || product.gender === "unisex");
}}

export function getAllProducts(): Product[] {{
  return PRODUCTS;
}}
"""


def main() -> None:
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True)
    cap = collect(SRC / "Runner Cap ", "runner-cap")
    solid = collect(SRC / "Solid color t shirt", "solid-color-t-shirt")
    washed = collect(SRC / "Washed Cotton", "washed-cotton")
    products = [
        product("Runner Cap", "runner-cap", "OBT-CAP", "Caps", ["One Size"], cap, ["Black", "Grey"]),
        product(
            "Solid Color T-Shirt",
            "solid-color-t-shirt",
            "OBT-TEE",
            "Tees",
            ["S", "M", "L", "XL", "2XL"],
            solid,
            ["Black", "Beige", "Dark Grey", "Light Blue"],
        ),
        product(
            "Washed Cotton",
            "washed-cotton",
            "OBT-WASH",
            "Tees",
            ["S", "M", "L", "XL", "2XL"],
            washed,
            ["Black", "Beige", "Light Grey", "Light Blue", "Royal Blue"],
        ),
    ]
    DATA.write_text(emit(products))
    print(f"Wrote {DATA}")
    print(f"Images: {len(list(OUT_DIR.glob('*.webp')))}")
    for item in products:
        print(item["slug"], [variant["colorName"] for variant in item["variants"]], "images", sum(len(v["images"]) for v in item["variants"]))


if __name__ == "__main__":
    main()
