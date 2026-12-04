import productsData from "@/content/products.json";
export type ProductCategory = "wearables" | "accessories" | "home";

export type ProductStockStatus =
  | "made-to-order"
  | "limited-ready"
  | "ready-to-ship";

export interface ProductReview {
  name: string;
  location: string;
  rating: number;
  quote: string;
}

export interface Product {
  id: string;
  name: string;
  priceInr: number;
  category: ProductCategory;
  images: string[];
  imageDescription: string;
  shortDescription: string;
  description: string;
  materials: string[];
  sizes: string[];
  dimensions: string[];
  care: string[];
  leadTime: string;
  colorOptions: string[];
  customizationNote: string;
  stockStatus: ProductStockStatus;
  tags: string[];
  collection: string;
  suitableFor: string;
  featured: boolean;
  bestSeller: boolean;
  sortOrder: number;
  /** Legacy sample review; not shown on the site. */
  review?: ProductReview;
  /** Fixed search words (see src/content/schema.ts). They never change where a piece appears. */
  keywords?: string[];
  /** Optional alt text for photos after the first. */
  imageAlts?: string[];
  seoDescription: string;
}

export const categoryLabels: Record<ProductCategory, string> = {
  wearables: "Wearables",
  accessories: "Accessories",
  home: "Home Decor",
};

export const stockStatusLabels: Record<ProductStockStatus, string> = {
  "made-to-order": "Made to order",
  "limited-ready": "Limited ready stock",
  "ready-to-ship": "Ready to ship",
};

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatPrice(priceInr: number) {
  return currencyFormatter.format(priceInr);
}

export function getAverageRating(product: Product) {
  return product.review?.rating ?? 0;
}

export function getProductImageAlt(product: Product, index: number) {
  if (index === 0) {
    return product.imageDescription;
  }

  return product.imageAlts?.[index] || `${product.name} detail view ${index + 1}`;
}

/** Edited from /admin › Crochet pieces. File order is the order pieces are listed. */
export const products: Product[] = productsData as Product[];

export const featuredProducts = products.filter((product) => product.featured);

export const shopFilterTags = [
  { value: "all", label: "All pieces" },
  { value: "bestseller", label: "Best sellers" },
  { value: "custom-fit", label: "Custom fit" },
  { value: "giftable", label: "Giftable" },
  { value: "ready-to-ship", label: "Ready to ship" },
  { value: "little-ones", label: "For little ones" },
] as const;

export function getProductById(id?: string) {
  return products.find((product) => product.id === id);
}

export function getRelatedProducts(product: Product, limit = 3) {
  return products
    .filter((candidate) => candidate.id !== product.id)
    .map((candidate) => {
      const sharedTags = candidate.tags.filter((tag) =>
        product.tags.includes(tag),
      ).length;
      const sharedCategoryBonus = candidate.category === product.category ? 2 : 0;
      const featuredBonus = candidate.featured ? 1 : 0;

      return {
        candidate,
        score: sharedTags + sharedCategoryBonus + featuredBonus,
      };
    })
    .sort((left, right) => {
      if (right.score !== left.score) {
        return right.score - left.score;
      }

      return right.candidate.sortOrder - left.candidate.sortOrder;
    })
    .slice(0, limit)
    .map(({ candidate }) => candidate);
}
