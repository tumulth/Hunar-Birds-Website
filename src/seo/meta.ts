/**
 * Every page's search title, description, preview image and Google structured data, in one place.
 *
 * The pages read it at runtime (useSeo), and the build reads it to write a real HTML file per page
 * plus sitemap.xml, so search engines and link previews see the right words without running JavaScript.
 * Keep this file free of "@/" imports: the build loads it outside the app.
 */
import artworksData from "../content/artworks.json";
import journalData from "../content/journal.json";
import productsData from "../content/products.json";
import siteData from "../content/site.json";
import { SHIPPING_FEE_INR } from "../lib/shipping";

export const SITE_URL = siteData.url.replace(/\/$/, "");
export const SITE_NAME = siteData.name;
export const DEFAULT_SOCIAL_IMAGE = "/social-preview.jpg";

type Schema = Record<string, unknown>;

export interface PageSeo {
  path: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  schema?: Schema[];
  /** Personal pages (bag, wishlist) and the 404 page stay out of search results and the sitemap. */
  noindex?: boolean;
  /** Plain HTML shown to crawlers before the app loads; the app replaces it. */
  body?: string;
  lastModified?: string;
  priority?: number;
}

interface ProductRow {
  id: string;
  name: string;
  priceInr: number;
  category: "wearables" | "accessories" | "home";
  images: string[];
  imageDescription: string;
  shortDescription: string;
  description: string;
  seoDescription: string;
  materials: string[];
  colorOptions: string[];
  stockStatus: "ready-to-ship" | "limited-ready" | "made-to-order";
  leadTime: string;
}

interface ArtworkRow {
  id: string;
  title: string;
  image: string;
  originalPrice: number;
  printPrice: number;
  description: string;
  longDescription: string;
  medium: string;
}

interface PostRow {
  slug: string;
  title: string;
  excerpt: string;
  date: string;
  category: string;
  image?: string;
  sections: Array<{ heading: string; body: string }>;
}

export const products = productsData as unknown as ProductRow[];
export const artworks = artworksData as unknown as ArtworkRow[];
export const posts = journalData as unknown as PostRow[];

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`);
const rupees = (value: number) => `₹${value.toLocaleString("en-IN")}`;

/** Search results show about 155 characters; cut at a word, never mid-word. */
export function clip(text: string, max = 158) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const CATEGORY_WORDS: Record<ProductRow["category"], { label: string; keyword: string }> = {
  wearables: { label: "Crochet wearables", keyword: "handmade crochet clothing" },
  accessories: { label: "Crochet accessories", keyword: "handmade crochet accessories" },
  home: { label: "Crochet home decor", keyword: "handmade crochet home decor" },
};

const availabilityText = (product: ProductRow) =>
  product.stockStatus === "made-to-order" ? `Made to order in ${product.leadTime}` : "Ready to ship";

const organization: Schema = {
  "@context": "https://schema.org",
  "@type": "OnlineStore",
  "@id": `${SITE_URL}/#store`,
  name: SITE_NAME,
  url: SITE_URL,
  logo: absoluteUrl("/hunar-birds-logo.png"),
  image: absoluteUrl(DEFAULT_SOCIAL_IMAGE),
  description: siteData.description,
  email: siteData.email,
  telephone: `+${siteData.whatsappNumber}`,
  address: { "@type": "PostalAddress", addressCountry: "IN" },
  areaServed: { "@type": "Country", name: "India" },
  currenciesAccepted: "INR",
};

const website: Schema = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: SITE_URL,
  publisher: { "@id": `${SITE_URL}/#store` },
};

function breadcrumb(items: Array<[string, string]>): Schema {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: absoluteUrl(path),
    })),
  };
}

const shippingDetails = {
  "@type": "OfferShippingDetails",
  shippingRate: { "@type": "MonetaryAmount", value: SHIPPING_FEE_INR, currency: "INR" },
  shippingDestination: { "@type": "DefinedRegion", addressCountry: "IN" },
};

/* ------------------------------------------------------------------ */
/* Crawler-visible HTML (replaced by the app once it loads)            */
/* ------------------------------------------------------------------ */

const NAV_LINKS: Array<[string, string]> = [
  ["/shop-crochet", "Shop handmade crochet"],
  ["/shop-crochet?category=wearables", "Crochet wearables"],
  ["/shop-crochet?category=accessories", "Crochet accessories"],
  ["/shop-crochet?category=home", "Crochet home decor"],
  ["/art-gallery", "Original paintings and prints"],
  ["/about", "About Hunar Birds"],
  ["/journal", "Journal"],
  ["/contact", "Contact"],
  ["/shipping-returns", "Shipping and returns"],
  ["/privacy-policy", "Privacy policy"],
  ["/terms", "Terms and conditions"],
];

function page(h1: string, intro: string, extra = "") {
  const nav = NAV_LINKS.map(([href, label]) => `<li><a href="${escapeHtml(href)}">${escapeHtml(label)}</a></li>`).join("");
  return `<main><h1>${escapeHtml(h1)}</h1><p>${escapeHtml(intro)}</p>${extra}<nav aria-label="Site"><ul>${nav}</ul></nav></main>`;
}

const productList = (list: ProductRow[]) =>
  `<ul>${list
    .map((p) => `<li><a href="/product/${p.id}">${escapeHtml(p.name)}</a>, ${rupees(p.priceInr)}. ${escapeHtml(p.shortDescription)}</li>`)
    .join("")}</ul>`;

const artList = () =>
  `<ul>${artworks
    .map((a) => `<li><a href="/art/${a.id}">${escapeHtml(a.title)}</a>, prints from ${rupees(a.printPrice)}. ${escapeHtml(a.description)}</li>`)
    .join("")}</ul>`;

/* ------------------------------------------------------------------ */
/* Fixed pages                                                         */
/* ------------------------------------------------------------------ */

export const STATIC_PAGES: Record<string, PageSeo> = {
  "/": {
    path: "/",
    title: "Handmade Crochet Clothing & Decor, Made in India | Hunar Birds",
    description:
      "Shop handmade crochet tops, skirts, baby frocks, bandanas, blankets and coasters, made to your size in India. Plus original Madhubani-inspired paintings.",
    schema: [organization, website],
    priority: 1,
  },
  "/shop-crochet": {
    path: "/shop-crochet",
    title: "Shop Handmade Crochet Tops, Accessories & Home Decor | Hunar Birds",
    description:
      "Handmade crochet tops, skirts, baby sets, bandanas, mitts, blankets, cushion covers and coasters. Made to your measurements in India. Tracked shipping.",
    priority: 0.9,
  },
  "/art-gallery": {
    path: "/art-gallery",
    title: "Madhubani-Inspired Paintings & Fine Art Prints | Hunar Birds",
    description:
      "Buy original hand-painted Madhubani-inspired, devotional and landscape paintings, or fine art prints, from Hunar Birds in India.",
    priority: 0.9,
  },
  "/about": {
    path: "/about",
    title: "About Hunar Birds | A Handmade Crochet & Art Studio in India",
    description:
      "Hunar means skill. Meet the small studio in India that crochets clothing, accessories and home decor by hand, and paints original art.",
    priority: 0.6,
  },
  "/contact": {
    path: "/contact",
    title: "Contact Hunar Birds | Custom Crochet Orders on WhatsApp",
    description:
      "Order a custom crochet piece, ask about sizing or gifting, or commission a painting. Message Hunar Birds on WhatsApp or by email.",
    priority: 0.6,
  },
  "/shipping-returns": {
    path: "/shipping-returns",
    title: "Shipping & Returns | Hunar Birds",
    description: "How Hunar Birds ships handmade crochet and art across India with tracking, and what happens if a piece arrives damaged.",
    priority: 0.4,
  },
  "/size-guide": {
    path: "/size-guide",
    title: "Crochet Size Guide: How to Measure for a Custom Fit | Hunar Birds",
    description: "Measure yourself for a made-to-measure crochet top, skirt or baby set. Simple steps and size charts from Hunar Birds.",
    priority: 0.5,
  },
  "/journal": {
    path: "/journal",
    title: "Crochet Care, Gift Ideas & Custom Order Guides | Hunar Birds Journal",
    description: "Notes from the Hunar Birds studio: how custom crochet orders work, how to care for handmade pieces, and gift ideas.",
    priority: 0.6,
  },
  "/testimonials": {
    path: "/testimonials",
    title: "Customer Reviews | Hunar Birds",
    description: "What customers say about their handmade crochet pieces and paintings from Hunar Birds.",
    priority: 0.4,
  },
  "/order-tracking": {
    path: "/order-tracking",
    title: "Track Your Order | Hunar Birds",
    description: "Check where your Hunar Birds parcel is with your tracking number, or ask the maker on WhatsApp.",
    priority: 0.3,
  },
  "/privacy-policy": {
    path: "/privacy-policy",
    title: "Privacy Policy | Hunar Birds",
    description: "What information Hunar Birds collects when you browse, order on WhatsApp or pay online, and how it is used and protected.",
    priority: 0.2,
  },
  "/terms": {
    path: "/terms",
    title: "Terms & Conditions | Hunar Birds",
    description: "The terms for buying handmade crochet and art from Hunar Birds: orders, prices, payment, shipping and returns.",
    priority: 0.2,
  },
  "/wishlist": {
    path: "/wishlist",
    title: "Saved Pieces | Hunar Birds",
    description: "The handmade pieces you saved on Hunar Birds.",
    noindex: true,
  },
  "/inquiry-bag": {
    path: "/inquiry-bag",
    title: "Your Bag | Hunar Birds",
    description: "The handmade pieces in your Hunar Birds bag.",
    noindex: true,
  },
};

export const NOT_FOUND_SEO: PageSeo = {
  path: "/404",
  title: "Page Not Found | Hunar Birds",
  description: "This page does not exist. Browse handmade crochet and original art from Hunar Birds instead.",
  noindex: true,
};

export const CATEGORY_SEO: Record<ProductRow["category"], { title: string; description: string }> = {
  wearables: {
    title: "Handmade Crochet Tops, Skirts & Baby Frocks | Hunar Birds",
    description: "Crochet tops, skirts, dresses and baby frock sets, handmade in India and made to your measurements, in the colours you choose.",
  },
  accessories: {
    title: "Crochet Bandanas, Headbands & Fingerless Gloves | Hunar Birds",
    description: "Handmade crochet bandanas, headbands, fingerless mitts and hair accessories from India. Many ready to ship.",
  },
  home: {
    title: "Crochet Blankets, Cushion Covers, Runners & Coasters | Hunar Birds",
    description: "Handmade crochet home decor from India: baby blankets, throws, cushion covers, table runners and coaster sets.",
  },
};

/* ------------------------------------------------------------------ */
/* Pieces, paintings and posts                                         */
/* ------------------------------------------------------------------ */

export function productSeo(product: ProductRow): PageSeo {
  const words = CATEGORY_WORDS[product.category];
  const hasCrochet = /crochet/i.test(product.name);
  const title = `${product.name}${hasCrochet ? "" : " | Handmade Crochet"} | Hunar Birds`;
  const lead = `${rupees(product.priceInr)} · ${availabilityText(product)}.`;
  const path = `/product/${product.id}`;
  const availability = {
    "ready-to-ship": "https://schema.org/InStock",
    "limited-ready": "https://schema.org/LimitedAvailability",
    "made-to-order": "https://schema.org/MadeToOrder",
  }[product.stockStatus];

  return {
    path,
    title,
    description: clip(`${lead} ${product.seoDescription || product.shortDescription}`),
    image: product.images[0],
    imageAlt: product.imageDescription,
    priority: 0.8,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: product.images.map(absoluteUrl),
        sku: product.id,
        category: words.label,
        material: product.materials.join(", "),
        color: product.colorOptions.join(", "),
        brand: { "@type": "Brand", name: SITE_NAME },
        offers: {
          "@type": "Offer",
          url: absoluteUrl(path),
          priceCurrency: "INR",
          price: product.priceInr,
          availability,
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails,
        },
      },
      breadcrumb([
        ["Home", "/"],
        [words.label, `/shop-crochet?category=${product.category}`],
        [product.name, path],
      ]),
    ],
    body: page(
      product.name,
      `${lead} ${product.description}`,
      `<img src="${escapeHtml(product.images[0])}" alt="${escapeHtml(product.imageDescription)}" width="800"><p>${escapeHtml(
        words.keyword,
      )}, handmade by Hunar Birds in India. Materials: ${escapeHtml(product.materials.join(", "))}.</p>`,
    ),
  };
}

export function artworkSeo(artwork: ArtworkRow): PageSeo {
  const path = `/art/${artwork.id}`;
  return {
    path,
    title: `${artwork.title} | Original Painting & Print | Hunar Birds`,
    description: clip(
      `Original ${rupees(artwork.originalPrice)} · Print ${rupees(artwork.printPrice)}. ${artwork.description}`,
    ),
    image: artwork.image,
    imageAlt: artwork.title,
    priority: 0.7,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "Product",
        name: artwork.title,
        description: artwork.longDescription,
        image: [absoluteUrl(artwork.image)],
        sku: artwork.id,
        category: "Paintings",
        brand: { "@type": "Brand", name: SITE_NAME },
        offers: [
          { name: "Fine art print", price: artwork.printPrice },
          { name: "Original painting", price: artwork.originalPrice },
        ].map((offer) => ({
          "@type": "Offer",
          name: offer.name,
          url: absoluteUrl(path),
          priceCurrency: "INR",
          price: offer.price,
          availability: "https://schema.org/InStock",
          itemCondition: "https://schema.org/NewCondition",
          seller: { "@id": `${SITE_URL}/#store` },
          shippingDetails,
        })),
      },
      breadcrumb([
        ["Home", "/"],
        ["Original art", "/art-gallery"],
        [artwork.title, path],
      ]),
    ],
    body: page(
      artwork.title,
      `Original painting ${rupees(artwork.originalPrice)}, fine art print ${rupees(artwork.printPrice)}. ${artwork.longDescription}`,
      `<img src="${escapeHtml(artwork.image)}" alt="${escapeHtml(artwork.title)}" width="800">`,
    ),
  };
}

export function postSeo(post: PostRow): PageSeo {
  const path = `/journal/${post.slug}`;
  return {
    path,
    title: `${post.title} | Hunar Birds Journal`,
    description: clip(post.excerpt),
    image: post.image,
    imageAlt: post.title,
    lastModified: post.date,
    priority: 0.5,
    schema: [
      {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.excerpt,
        datePublished: post.date,
        image: post.image ? [absoluteUrl(post.image)] : undefined,
        author: { "@type": "Organization", name: SITE_NAME },
        publisher: { "@id": `${SITE_URL}/#store` },
        mainEntityOfPage: absoluteUrl(path),
      },
      breadcrumb([
        ["Home", "/"],
        ["Journal", "/journal"],
        [post.title, path],
      ]),
    ],
    body: page(
      post.title,
      post.excerpt,
      post.sections.map((s) => `<h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.body)}</p>`).join(""),
    ),
  };
}

/** Every page the build writes, with crawler-visible HTML for the listing pages. */
export function allPages(): PageSeo[] {
  const fixed = Object.values(STATIC_PAGES).map((seo) => {
    if (seo.body) return seo;
    const extra =
      seo.path === "/" || seo.path === "/shop-crochet"
        ? productList(products) + (seo.path === "/" ? artList() : "")
        : seo.path === "/art-gallery"
          ? artList()
          : seo.path === "/journal"
            ? `<ul>${posts.map((p) => `<li><a href="/journal/${p.slug}">${escapeHtml(p.title)}</a></li>`).join("")}</ul>`
            : "";
    const h1 = seo.title.split(" | ")[0];
    return { ...seo, body: page(h1, seo.description, extra) };
  });
  return [...fixed, ...products.map(productSeo), ...artworks.map(artworkSeo), ...posts.map(postSeo)];
}
