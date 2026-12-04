import { describe, expect, it } from "vitest";
import artworks from "@/content/artworks.json";
import journal from "@/content/journal.json";
import products from "@/content/products.json";
import site from "@/content/site.json";
import {
  UPLOAD_PATH_PATTERN,
  artworksFileSchema,
  deriveSectionTags,
  imagePathSchema,
  journalFileSchema,
  productImagePath,
  productPlacements,
  productSchema,
  productsFileSchema,
  readTimeFor,
  siteSchema,
  slugify,
} from "@/content/schema";
import { buildLeadTime } from "@/admin/pages/Pieces";

const base = products[0];

describe("current website content", () => {
  it("passes the same rules the admin enforces", () => {
    expect(productsFileSchema.safeParse(products).success).toBe(true);
    expect(artworksFileSchema.safeParse(artworks).success).toBe(true);
    expect(journalFileSchema.safeParse(journal).success).toBe(true);
    expect(siteSchema.safeParse(site).success).toBe(true);
  });
});

describe("section tags", () => {
  it("come only from the ticks and availability", () => {
    expect(
      deriveSectionTags({ bestSeller: true, stockStatus: "ready-to-ship", customFit: false, giftable: true, littleOnes: false }),
    ).toEqual(["bestseller", "giftable", "ready-to-ship"]);
    expect(
      deriveSectionTags({ bestSeller: false, stockStatus: "made-to-order", customFit: true, giftable: false, littleOnes: true }),
    ).toEqual(["custom-fit", "little-ones"]);
  });

  it("are refused when they disagree with the fields they come from", () => {
    const notBestSeller = { ...base, bestSeller: false, tags: ["bestseller"] };
    expect(productSchema.safeParse(notBestSeller).success).toBe(false);

    const wrongStock = { ...base, stockStatus: "made-to-order", tags: ["ready-to-ship"], bestSeller: false };
    expect(productSchema.safeParse(wrongStock).success).toBe(false);

    const madeUpTag = { ...base, tags: [...base.tags, "summer-sale"] };
    expect(productSchema.safeParse(madeUpTag).success).toBe(false);
  });

  it("put a piece in exactly the places they say", () => {
    const places = productPlacements({ category: "home", tags: ["little-ones"], stockStatus: "made-to-order", priceInr: 2400, featured: false });
    expect(places).toEqual([
      "Shop › Home Decor tab",
      "Homepage › Home Decor tile",
      "Shop › 'Made to order' availability filter",
      "Homepage › For little ones tab",
    ]);

    const more = productPlacements({ category: "accessories", tags: ["bestseller", "ready-to-ship"], stockStatus: "ready-to-ship", priceInr: 650, featured: true });
    expect(more).toContain("Homepage › Best sellers tab");
    expect(more).toContain("Homepage › Ready to ship tab");
    expect(more).toContain("Homepage › Gifts under ₹1,000 tab");
    expect(more).toContain("Shop › pinned near the top when sorted by Featured");
    expect(more).not.toContain("Homepage › For little ones tab");
  });
});

describe("names and file names", () => {
  it("makes clean web addresses", () => {
    expect(slugify("Ocean Bloom Crochet Top!")).toBe("ocean-bloom-crochet-top");
    expect(slugify("  Café  Crème & Rose ")).toBe("cafe-creme-and-rose");
    expect(slugify("Baby's 1st -- Frock")).toBe("baby-s-1st-frock");
  });

  it("builds SEO photo names by category, colour and angle", () => {
    expect(productImagePath({ category: "wearables", slug: "ocean-bloom-crochet-top", colour: "Ocean blue", view: "front", taken: [] })).toBe(
      "public/images/products/wearables/ocean-bloom-crochet-top-ocean-blue-front.webp",
    );
    expect(productImagePath({ category: "accessories", slug: "lavender-edge-bandana", colour: "Lavender", view: "worn", taken: [] })).toBe(
      "public/images/products/accessories/lavender-edge-bandana-crochet-lavender-worn.webp",
    );
    const taken = ["/images/products/home/mauve-blanket-crochet-mauve-flat-lay.webp"];
    expect(productImagePath({ category: "home", slug: "mauve-blanket", colour: "Mauve", view: "flat-lay", taken })).toBe(
      "public/images/products/home/mauve-blanket-crochet-mauve-flat-lay-2.webp",
    );
    expect(productImagePath({ category: "home", slug: "mauve-blanket", view: "detail", taken: [], ext: "jpg" })).toBe(
      "public/images/products/home/mauve-blanket-crochet-detail.jpg",
    );
  });

  it("only lets uploads land in the photo folders", () => {
    expect(UPLOAD_PATH_PATTERN.test("public/images/products/wearables/a-b-front.webp")).toBe(true);
    expect(UPLOAD_PATH_PATTERN.test("public/images/art/peacock-painting.jpg")).toBe(true);
    expect(UPLOAD_PATH_PATTERN.test("public/images/products/wearables/../../../index.webp")).toBe(false);
    expect(UPLOAD_PATH_PATTERN.test("public/images/products/shoes/a.webp")).toBe(false);
    expect(UPLOAD_PATH_PATTERN.test("public/images/art/Peacock.webp")).toBe(false);
    expect(UPLOAD_PATH_PATTERN.test("src/content/products.json")).toBe(false);
    expect(UPLOAD_PATH_PATTERN.test("public/images/art/x.svg")).toBe(false);
    expect(imagePathSchema.safeParse("/images/journal/how-to-wash-cover.webp").success).toBe(true);
    expect(imagePathSchema.safeParse("https://example.com/a.webp").success).toBe(false);
  });
});

describe("small helpers", () => {
  it("writes making time the way the rules expect", () => {
    const leadTime = (value: string) => productSchema.safeParse({ ...base, leadTime: value }).success;
    expect(buildLeadTime("4", "6", "days")).toBe("4 to 6 days");
    expect(buildLeadTime("1", "", "weeks")).toBe("1 week");
    expect(buildLeadTime("2", "", "weeks")).toBe("2 weeks");
    for (const value of ["4 to 6 days", "1 week", "2 weeks", "1 day"]) expect(leadTime(value)).toBe(true);
    expect(leadTime("about a week")).toBe(false);
  });

  it("estimates reading time", () => {
    const words = Array.from({ length: 450 }, () => "stitch").join(" ");
    expect(readTimeFor([{ heading: "Intro", body: words }])).toBe("2 min read");
    expect(readTimeFor([{ heading: "Hi", body: "short" }])).toBe("1 min read");
  });
});
