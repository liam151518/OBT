/**
 * Catalog of the live One Body Temple products.
 * Photos: ~/Desktop/OBT Product. Rebuild with scripts/build-desktop-catalog.py.
 * Do not run scripts/generate-product-data.ts — that restores the old Tapstitch catalog.
 */

export type Gender = "female" | "male" | "unisex";

export type SizeOffer = { single: boolean; pack3: boolean; pack5: boolean };

export type ProductVariant = {
  colorName: string;
  colorId: string;
  src: string | null;
  images: string[];
  accent: string;
  sellable?: Record<string, SizeOffer>;
};

export type Product = {
  slug: string;
  name: string;
  productCode: string;
  gender: Gender;
  category: string;
  sizes: string[];
  variantCount: number;
  representative: {
    colorName: string;
    src: string;
    width: number;
    height: number;
  };
  accent: string;
  price: number;
  cost: number;
  packEligible: boolean;
  tapstitchUrl: string;
  diskFolder: string;
  aliasUsed: boolean;
  variants: ProductVariant[];
  founderSellable?: Record<string, boolean>;
};

export const PRODUCTS: Product[] = [
  {
    "slug": "runner-cap",
    "name": "Runner Cap",
    "productCode": "OBT-CAP",
    "gender": "unisex",
    "category": "Caps",
    "sizes": [
      "One Size"
    ],
    "variantCount": 2,
    "representative": {
      "colorName": "Black",
      "src": "/products/runner-cap-black-1.webp",
      "width": 958,
      "height": 1200
    },
    "accent": "#1a1a1a",
    "price": 450,
    "cost": 180,
    "packEligible": false,
    "tapstitchUrl": "",
    "diskFolder": "Runner Cap",
    "aliasUsed": false,
    "variants": [
      {
        "colorName": "Black",
        "colorId": "black",
        "src": "/products/runner-cap-black-1.webp",
        "images": [
          "/products/runner-cap-black-1.webp",
          "/products/runner-cap-black-2.webp",
          "/products/runner-cap-black-3.webp",
          "/products/runner-cap-black-4.webp"
        ],
        "accent": "#1a1a1a"
      },
      {
        "colorName": "Grey",
        "colorId": "grey",
        "src": "/products/runner-cap-grey-1.webp",
        "images": [
          "/products/runner-cap-grey-1.webp",
          "/products/runner-cap-grey-2.webp",
          "/products/runner-cap-grey-3.webp",
          "/products/runner-cap-grey-4.webp"
        ],
        "accent": "#7a7a7e"
      }
    ]
  },
  {
    "slug": "solid-color-t-shirt",
    "name": "Solid Color T-Shirt",
    "productCode": "OBT-TEE",
    "gender": "unisex",
    "category": "Tees",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "variantCount": 5,
    "representative": {
      "colorName": "Black",
      "src": "/products/solid-color-t-shirt-black-1.webp",
      "width": 958,
      "height": 1200
    },
    "accent": "#1a1a1a",
    "price": 550,
    "cost": 210,
    "packEligible": true,
    "tapstitchUrl": "",
    "diskFolder": "Solid Color T-Shirt",
    "aliasUsed": false,
    "variants": [
      {
        "colorName": "Black",
        "colorId": "black",
        "src": "/products/solid-color-t-shirt-black-1.webp",
        "images": [
          "/products/solid-color-t-shirt-black-1.webp",
          "/products/solid-color-t-shirt-black-2.webp"
        ],
        "accent": "#1a1a1a"
      },
      {
        "colorName": "Beige",
        "colorId": "beige",
        "src": "/products/solid-color-t-shirt-beige-1.webp",
        "images": [
          "/products/solid-color-t-shirt-beige-1.webp",
          "/products/solid-color-t-shirt-beige-2.webp"
        ],
        "accent": "#c8b89a"
      },
      {
        "colorName": "Dark Grey",
        "colorId": "dark-grey",
        "src": "/products/solid-color-t-shirt-dark-grey-1.webp",
        "images": [
          "/products/solid-color-t-shirt-dark-grey-1.webp",
          "/products/solid-color-t-shirt-dark-grey-2.webp"
        ],
        "accent": "#4a4a4e"
      },
      {
        "colorName": "Light Blue",
        "colorId": "light-blue",
        "src": "/products/solid-color-t-shirt-light-blue-1.webp",
        "images": [
          "/products/solid-color-t-shirt-light-blue-1.webp",
          "/products/solid-color-t-shirt-light-blue-2.webp"
        ],
        "accent": "#8ac4d8"
      },
      {
        "colorName": "White",
        "colorId": "white",
        "src": "/products/solid-color-t-shirt-white-1.webp",
        "images": [
          "/products/solid-color-t-shirt-white-1.webp",
          "/products/solid-color-t-shirt-white-2.webp"
        ],
        "accent": "#f4f4f4"
      }
    ]
  },
  {
    "slug": "crew-socks",
    "name": "Crew Socks",
    "productCode": "OBT-SOCK",
    "gender": "unisex",
    "category": "Socks",
    "sizes": [
      "One Size"
    ],
    "variantCount": 1,
    "representative": {
      "colorName": "White",
      "src": "/products/crew-socks-white-1.webp",
      "width": 817,
      "height": 1024
    },
    "accent": "#f4f4f4",
    "price": 200,
    "cost": 80,
    "packEligible": false,
    "tapstitchUrl": "",
    "diskFolder": "Crew Socks",
    "aliasUsed": false,
    "variants": [
      {
        "colorName": "White",
        "colorId": "white",
        "src": "/products/crew-socks-white-1.webp",
        "images": [
          "/products/crew-socks-white-1.webp",
          "/products/crew-socks-white-2.webp",
          "/products/crew-socks-white-3.webp",
          "/products/crew-socks-white-4.webp",
          "/products/crew-socks-white-5.webp"
        ],
        "accent": "#f4f4f4"
      }
    ]
  },
  {
    "slug": "washed-cotton",
    "name": "Washed Cotton",
    "productCode": "OBT-WASH",
    "gender": "unisex",
    "category": "Tees",
    "sizes": [
      "S",
      "M",
      "L",
      "XL",
      "2XL"
    ],
    "variantCount": 5,
    "representative": {
      "colorName": "Black",
      "src": "/products/washed-cotton-black-1.webp",
      "width": 958,
      "height": 1200
    },
    "accent": "#1a1a1a",
    "price": 650,
    "cost": 260,
    "packEligible": true,
    "tapstitchUrl": "",
    "diskFolder": "Washed Cotton",
    "aliasUsed": false,
    "variants": [
      {
        "colorName": "Black",
        "colorId": "black",
        "src": "/products/washed-cotton-black-1.webp",
        "images": [
          "/products/washed-cotton-black-1.webp",
          "/products/washed-cotton-black-2.webp"
        ],
        "accent": "#1a1a1a"
      },
      {
        "colorName": "Beige",
        "colorId": "beige",
        "src": "/products/washed-cotton-beige-1.webp",
        "images": [
          "/products/washed-cotton-beige-1.webp",
          "/products/washed-cotton-beige-2.webp"
        ],
        "accent": "#c8b89a"
      },
      {
        "colorName": "Light Grey",
        "colorId": "light-grey",
        "src": "/products/washed-cotton-light-grey-1.webp",
        "images": [
          "/products/washed-cotton-light-grey-1.webp",
          "/products/washed-cotton-light-grey-2.webp"
        ],
        "accent": "#c8c5c0"
      },
      {
        "colorName": "Light Blue",
        "colorId": "light-blue",
        "src": "/products/washed-cotton-light-blue-1.webp",
        "images": [
          "/products/washed-cotton-light-blue-1.webp",
          "/products/washed-cotton-light-blue-2.webp"
        ],
        "accent": "#8ac4d8"
      },
      {
        "colorName": "Royal Blue",
        "colorId": "royal-blue",
        "src": "/products/washed-cotton-royal-blue-1.webp",
        "images": [
          "/products/washed-cotton-royal-blue-1.webp",
          "/products/washed-cotton-royal-blue-2.webp"
        ],
        "accent": "#3a5fb8"
      }
    ]
  }
];

const BY_SLUG: Map<string, Product> = new Map(PRODUCTS.map((p) => [p.slug, p]));

export function getProductBySlug(slug: string): Product | undefined {
  return BY_SLUG.get(slug);
}

export function getProductsByGender(gender: "female" | "male"): Product[] {
  return PRODUCTS.filter((product) => product.gender === gender || product.gender === "unisex");
}

export function getAllProducts(): Product[] {
  return PRODUCTS;
}
