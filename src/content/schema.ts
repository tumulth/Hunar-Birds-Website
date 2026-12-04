/**
 * The rulebook for everything the admin page can edit.
 *
 * The website and the admin both import from here, so a rule changed here
 * changes in both places. The server re-checks every save against these
 * schemas, so nothing malformed can reach the live site.
 */
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Fixed vocabularies                                                  */
/* ------------------------------------------------------------------ */

export const PRODUCT_CATEGORIES = ["wearables", "accessories", "home"] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const CATEGORY_INFO: Record<
  ProductCategory,
  { label: string; examples: string; imageWord: string; shopUrl: string }
> = {
  wearables: {
    label: "Wearables",
    examples: "Tops, skirts, dresses, baby frocks and sets",
    imageWord: "crochet",
    shopUrl: "/shop-crochet?category=wearables",
  },
  accessories: {
    label: "Accessories",
    examples: "Bandanas, headbands, mitts, bags and hair pieces",
    imageWord: "crochet",
    shopUrl: "/shop-crochet?category=accessories",
  },
  home: {
    label: "Home Decor",
    examples: "Blankets, cushion covers, runners and coasters",
    imageWord: "crochet",
    shopUrl: "/shop-crochet?category=home",
  },
};

export const STOCK_STATUSES = ["ready-to-ship", "limited-ready", "made-to-order"] as const;
export type ProductStockStatus = (typeof STOCK_STATUSES)[number];

export const STOCK_INFO: Record<ProductStockStatus, { label: string; help: string }> = {
  "ready-to-ship": {
    label: "Ready to ship",
    help: "Already made and waiting. Ships in 1 to 2 business days.",
  },
  "limited-ready": {
    label: "Limited ready stock",
    help: "One or two are ready; more are made to order after that.",
  },
  "made-to-order": {
    label: "Made to order",
    help: "Crocheted after the customer confirms size and colour.",
  },
};

/**
 * Section tags decide WHERE a piece appears. They are never typed by hand:
 * the admin sets them from labelled checkboxes and from the availability field.
 */
export const SECTION_TAGS = ["bestseller", "custom-fit", "giftable", "little-ones", "ready-to-ship"] as const;
export type SectionTag = (typeof SECTION_TAGS)[number];

export const SECTION_TAG_INFO: Record<SectionTag, { label: string; help: string }> = {
  bestseller: {
    label: "Best seller",
    help: "Gets the 'Best seller' badge, appears in the homepage 'Best sellers' tab and the shop's 'Best sellers' filter.",
  },
  "custom-fit": {
    label: "Made to measure",
    help: "Appears in the shop's 'Made to measure' filter. Tick only if you can make it in the customer's measurements.",
  },
  giftable: {
    label: "Giftable",
    help: "Appears in the shop's 'Giftable' filter.",
  },
  "little-ones": {
    label: "For babies and little ones",
    help: "Appears in the homepage 'For little ones' tab.",
  },
  "ready-to-ship": {
    label: "Ready to ship",
    help: "Set automatically when availability is 'Ready to ship'. Appears in the 'Ready to ship' tab and filter.",
  },
};

/** Search words help the shop's search box only. They never move a piece. */
export const SEARCH_KEYWORDS = [
  "summer",
  "winter",
  "festival",
  "occasion",
  "floral",
  "pastel",
  "earthy",
  "cozy",
  "classic",
  "statement",
  "soft-cotton",
  "nursery",
  "decor",
] as const;

export const ART_TYPES = ["portrait", "landscape"] as const;

export const JOURNAL_CATEGORIES = ["Custom orders", "Care guide", "Gift guide", "Behind the craft", "Studio news"] as const;

/* ------------------------------------------------------------------ */
/* Field helpers                                                       */
/* ------------------------------------------------------------------ */

export const slugSchema = z
  .string()
  .min(3, "At least 3 characters")
  .max(70, "Keep it under 70 characters")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Only lowercase letters, numbers and single hyphens");

/** A site image path: either a legacy file or one uploaded through the admin. */
export const imagePathSchema = z
  .string()
  .regex(
    /^\/(?:products\/[^/]+\/[^/]+\.(?:png|jpe?g|webp)|paintings\/[^/]+\.(?:png|jpe?g|webp)|images\/(?:products\/(?:wearables|accessories|home)|art|journal|site)\/[a-z0-9-]+\.(?:webp|jpg))$/i,
    "Image path is not one the site can serve",
  );

/** Where admin uploads are allowed to be written in the repository. */
export const UPLOAD_PATH_PATTERN =
  /^public\/images\/(?:products\/(?:wearables|accessories|home)|art|journal|site)\/[a-z0-9-]+\.(?:webp|jpg)$/;

const textList = (label: string, max = 12) =>
  z.array(z.string().trim().min(1, `${label} cannot be empty`).max(200)).max(max);

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

export const productReviewSchema = z.object({
  name: z.string(),
  location: z.string(),
  rating: z.number().min(1).max(5),
  quote: z.string(),
});

export const productSchema = z
  .object({
    id: slugSchema,
    name: z.string().trim().min(3, "Give the piece a name").max(60, "Keep the name under 60 characters"),
    priceInr: z.number().int("Whole rupees only").min(50, "Price looks too low").max(500000),
    category: z.enum(PRODUCT_CATEGORIES),
    images: z.array(imagePathSchema).min(1, "Add at least one photo").max(8, "Up to 8 photos"),
    imageAlts: z.array(z.string()).optional(),
    imageDescription: z
      .string()
      .trim()
      .min(15, "Describe the main photo in a short sentence")
      .max(150, "Keep the photo description under 150 characters"),
    shortDescription: z.string().trim().min(20, "Add a one-line description").max(160),
    description: z.string().trim().min(40, "Add a fuller description").max(1200),
    materials: textList("Material").min(1, "Add at least one material"),
    sizes: textList("Size", 12),
    dimensions: textList("Dimension"),
    care: textList("Care step").min(1, "Add at least one care step"),
    leadTime: z
      .string()
      .trim()
      .regex(/^\d{1,2}( to \d{1,2})? (days?|weeks?)$/, "Write it like '4 to 6 days' or '2 weeks'"),
    colorOptions: textList("Colour", 10),
    customizationNote: z.string().trim().max(300),
    stockStatus: z.enum(STOCK_STATUSES),
    tags: z.array(z.enum(SECTION_TAGS)),
    keywords: z.array(z.enum(SEARCH_KEYWORDS)).default([]),
    collection: z.string().trim().max(40),
    suitableFor: z.string().trim().max(160),
    featured: z.boolean(),
    bestSeller: z.boolean(),
    sortOrder: z.number().int().min(0).max(9999),
    review: productReviewSchema.optional(),
    seoDescription: z
      .string()
      .trim()
      .min(70, "Google descriptions work best between 120 and 160 characters")
      .max(170, "Google cuts descriptions after about 160 characters"),
  })
  .superRefine((product, ctx) => {
    // Section tags must agree with the fields they come from, so nothing lands in the wrong place.
    if (product.bestSeller !== product.tags.includes("bestseller")) {
      ctx.addIssue({ code: "custom", path: ["tags"], message: "Best seller tick and tag disagree" });
    }
    if ((product.stockStatus === "ready-to-ship") !== product.tags.includes("ready-to-ship")) {
      ctx.addIssue({ code: "custom", path: ["tags"], message: "Ready to ship must match availability" });
    }
    if (new Set(product.tags).size !== product.tags.length) {
      ctx.addIssue({ code: "custom", path: ["tags"], message: "A section is ticked twice" });
    }
    if (new Set(product.images).size !== product.images.length) {
      ctx.addIssue({ code: "custom", path: ["images"], message: "The same photo is used twice" });
    }
  });

export const productsFileSchema = z.array(productSchema).superRefine((list, ctx) => {
  const seen = new Set<string>();
  list.forEach((product, index) => {
    if (seen.has(product.id)) {
      ctx.addIssue({ code: "custom", path: [index, "id"], message: `Two pieces share the web address "${product.id}"` });
    }
    seen.add(product.id);
  });
});

export type ProductInput = z.input<typeof productSchema>;
export type ProductRecord = z.output<typeof productSchema>;

/**
 * Builds the section tags from the fields the admin edits, so they can never drift apart.
 */
export function deriveSectionTags(input: {
  bestSeller: boolean;
  stockStatus: ProductStockStatus;
  customFit: boolean;
  giftable: boolean;
  littleOnes: boolean;
}): SectionTag[] {
  const tags: SectionTag[] = [];
  if (input.bestSeller) tags.push("bestseller");
  if (input.customFit) tags.push("custom-fit");
  if (input.giftable) tags.push("giftable");
  if (input.littleOnes) tags.push("little-ones");
  if (input.stockStatus === "ready-to-ship") tags.push("ready-to-ship");
  return tags;
}

/** Every place on the site a piece will show up, in plain words. Mirrors the site's own filters. */
export function productPlacements(product: Pick<ProductRecord, "category" | "tags" | "stockStatus" | "priceInr" | "featured">) {
  const places = [
    `Shop › ${CATEGORY_INFO[product.category].label} tab`,
    `Homepage › ${CATEGORY_INFO[product.category].label} tile`,
  ];
  if (product.tags.includes("bestseller")) places.push("Homepage › Best sellers tab", "Shop › Best sellers filter");
  if (product.stockStatus !== "made-to-order") places.push("Homepage › Ready to ship tab");
  places.push(`Shop › '${STOCK_INFO[product.stockStatus].label}' availability filter`);
  if (product.priceInr < 1000) places.push("Homepage › Gifts under ₹1,000 tab");
  if (product.tags.includes("little-ones")) places.push("Homepage › For little ones tab");
  if (product.tags.includes("giftable")) places.push("Shop › Giftable filter");
  if (product.tags.includes("custom-fit")) places.push("Shop › Made to measure filter");
  if (product.featured) places.push("Shop › pinned near the top when sorted by Featured");
  return places;
}

/* ------------------------------------------------------------------ */
/* Paintings                                                           */
/* ------------------------------------------------------------------ */

export const artworkSchema = z.object({
  id: slugSchema,
  title: z.string().trim().min(3).max(60),
  type: z.enum(ART_TYPES),
  image: imagePathSchema,
  imageAlt: z.string().trim().max(150).optional(),
  originalPrice: z.number().int().min(100).max(10000000),
  printPrice: z.number().int().min(50).max(1000000),
  description: z.string().trim().min(20).max(200),
  longDescription: z.string().trim().min(40).max(1500),
  medium: z.string().trim().min(3).max(80),
  printSize: z.string().trim().min(3).max(80),
});
export const artworksFileSchema = z.array(artworkSchema).superRefine((list, ctx) => {
  const seen = new Set<string>();
  list.forEach((art, index) => {
    if (seen.has(art.id)) ctx.addIssue({ code: "custom", path: [index, "id"], message: `Two paintings share "${art.id}"` });
    seen.add(art.id);
  });
});
export type ArtworkRecord = z.output<typeof artworkSchema>;

/* ------------------------------------------------------------------ */
/* Journal                                                             */
/* ------------------------------------------------------------------ */

export const journalPostSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(5).max(80),
  excerpt: z.string().trim().min(30).max(200),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date picker"),
  readTime: z.string().regex(/^\d{1,2} min read$/),
  category: z.enum(JOURNAL_CATEGORIES),
  image: imagePathSchema,
  imageAlt: z.string().trim().max(150).optional(),
  sections: z
    .array(z.object({ heading: z.string().trim().min(3).max(100), body: z.string().trim().min(20).max(3000) }))
    .min(1)
    .max(20),
});
export const journalFileSchema = z.array(journalPostSchema).superRefine((list, ctx) => {
  const seen = new Set<string>();
  list.forEach((post, index) => {
    if (seen.has(post.slug)) ctx.addIssue({ code: "custom", path: [index, "slug"], message: `Two posts share "${post.slug}"` });
    seen.add(post.slug);
  });
});
export type JournalRecord = z.output<typeof journalPostSchema>;

/* ------------------------------------------------------------------ */
/* Site details                                                        */
/* ------------------------------------------------------------------ */

export const siteSchema = z.object({
  name: z.string().trim().min(2).max(40),
  description: z.string().trim().min(30).max(200),
  shortDescription: z.string().trim().min(20).max(160),
  url: z.string().url(),
  defaultOgImage: z.string().startsWith("/"),
  whatsappNumber: z.string().regex(/^\d{10,15}$/, "Digits only, with country code, e.g. 919819716635"),
  whatsappDisplayNumber: z.string().trim().min(8).max(20),
  email: z.string().email(),
  country: z.string().trim().min(2).max(40),
  instagramUrl: z
    .string()
    .url()
    .regex(/^https:\/\/(www\.)?instagram\.com(\/[\w.\-/]*)?$/, "Must be an instagram.com link, e.g. https://www.instagram.com/hunarbirds/"),
  razorpayPaymentLink: z.union([z.literal(""), z.string().url()]),
  upiId: z.union([z.literal(""), z.string().regex(/^[\w.-]+@[\w.-]+$/, "Looks like name@bank")]),
  securePaymentNote: z.string().trim().min(10).max(300),
  shippingNote: z.string().trim().min(10).max(300),
  returnPolicyNote: z.string().trim().min(10).max(300),
  consultationNote: z.string().trim().min(10).max(300),
});
export type SiteRecord = z.output<typeof siteSchema>;

/* ------------------------------------------------------------------ */
/* Files the admin may write                                           */
/* ------------------------------------------------------------------ */

export const CONTENT_FILES = {
  "src/content/products.json": productsFileSchema,
  "src/content/artworks.json": artworksFileSchema,
  "src/content/journal.json": journalFileSchema,
  "src/content/site.json": siteSchema,
} as const;
export type ContentPath = keyof typeof CONTENT_FILES;
export const CONTENT_PATHS = Object.keys(CONTENT_FILES) as ContentPath[];

/* ------------------------------------------------------------------ */
/* Names and words                                                     */
/* ------------------------------------------------------------------ */

export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-")
    .slice(0, 70)
    .replace(/-+$/g, "");
}

/** Photo angles offered when naming a product photo. */
export const PHOTO_VIEWS = ["front", "back", "detail", "worn", "flat-lay", "styled", "close-up", "side", "packaging"] as const;

/**
 * SEO file name for an uploaded photo, e.g.
 * products/wearables/ocean-bloom-crochet-top-ocean-blue-front.webp
 */
export type PhotoExt = "webp" | "jpg";

export function productImagePath(args: {
  category: ProductCategory;
  slug: string;
  colour?: string;
  view: string;
  taken: string[];
  ext?: PhotoExt;
}) {
  const colour = args.colour ? slugify(args.colour).split("-").slice(0, 2).join("-") : "";
  const slug = args.slug.includes("crochet") ? args.slug : `${args.slug}-${CATEGORY_INFO[args.category].imageWord}`;
  const base = [slug, colour, slugify(args.view)].filter(Boolean).join("-");
  return uniquePath(`public/images/products/${args.category}/${base}`, args.taken, args.ext);
}

export function artImagePath(args: { slug: string; kind: "painting" | "print"; taken: string[]; ext?: PhotoExt }) {
  return uniquePath(`public/images/art/${args.slug}-${args.kind}`, args.taken, args.ext);
}

export function journalImagePath(args: { slug: string; taken: string[]; ext?: PhotoExt }) {
  return uniquePath(`public/images/journal/${args.slug}-cover`, args.taken, args.ext);
}

function uniquePath(base: string, taken: string[], ext: PhotoExt = "webp") {
  let candidate = `${base}.${ext}`;
  let n = 2;
  while (taken.includes(candidate) || taken.includes(candidate.replace(/^public/, ""))) {
    candidate = `${base}-${n}.${ext}`;
    n += 1;
  }
  return candidate;
}

/** Reading time for journal posts, at about 200 words a minute. */
export function readTimeFor(sections: Array<{ heading: string; body: string }>) {
  const words = sections.map((s) => `${s.heading} ${s.body}`).join(" ").split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}

/* ------------------------------------------------------------------ */
/* Photo rules (shown in the admin's photo guide and enforced on upload) */
/* ------------------------------------------------------------------ */

export const PHOTO_RULES = {
  product: { width: 1600, height: 2000, ratio: "4:5 portrait", minShortSide: 1000, maxKb: 450 },
  art: { longSide: 2000, ratio: "keep the painting's own shape", minShortSide: 1000, maxKb: 600 },
  journal: { width: 1600, height: 900, ratio: "16:9 landscape", minShortSide: 800, maxKb: 400 },
} as const;
