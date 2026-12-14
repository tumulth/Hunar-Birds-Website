/**
 * Build-time only: turns the SEO data in meta.ts into real HTML files, sitemap.xml and 404.html.
 * Used by the "hunar-birds-seo-pages" plugin in vite.config.ts.
 */
import { absoluteUrl, allPages, DEFAULT_SOCIAL_IMAGE, NOT_FOUND_SEO, products, artworks, SITE_NAME, type PageSeo } from "./meta";

const attr = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Everything between <!--seo--> and <!--/seo--> in index.html is replaced with this. */
export function headTags(seo: PageSeo) {
  const url = absoluteUrl(seo.path);
  const image = absoluteUrl(seo.image ?? DEFAULT_SOCIAL_IMAGE);
  const isDefaultImage = !seo.image || seo.image === DEFAULT_SOCIAL_IMAGE;
  const tags = [
    `<title>${attr(seo.title)}</title>`,
    `<meta name="description" content="${attr(seo.description)}" />`,
    `<meta name="robots" content="${seo.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"}" />`,
    seo.noindex ? "" : `<link rel="canonical" href="${attr(url)}" />`,
    `<meta property="og:site_name" content="${attr(SITE_NAME)}" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${attr(seo.title)}" />`,
    `<meta property="og:description" content="${attr(seo.description)}" />`,
    `<meta property="og:url" content="${attr(url)}" />`,
    `<meta property="og:image" content="${attr(image)}" />`,
    `<meta property="og:image:alt" content="${attr(seo.imageAlt ?? seo.title)}" />`,
    isDefaultImage ? `<meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />` : "",
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${attr(seo.title)}" />`,
    `<meta name="twitter:description" content="${attr(seo.description)}" />`,
    `<meta name="twitter:image" content="${attr(image)}" />`,
    seo.schema?.length
      ? `<script type="application/ld+json" id="route-structured-data">${JSON.stringify(seo.schema).replace(/</g, "\\u003c")}</script>`
      : "",
  ];
  return tags.filter(Boolean).join("\n    ");
}

export function renderPage(template: string, seo: PageSeo) {
  if (!template.includes("<!--seo-->") || !template.includes('<div id="root"></div>')) {
    throw new Error("index.html is missing the <!--seo--> block or the empty #root div");
  }
  return template
    .replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, `<!--seo-->\n    ${headTags(seo)}\n    <!--/seo-->`)
    .replace('<div id="root"></div>', `<div id="root">${seo.body ?? ""}</div>`);
}

/** Where each page's file goes in dist, e.g. /product/x -> product/x.html (served by the rewrites in vercel.json). */
export const outputFile = (path: string) => (path === "/" ? "index.html" : `${path.replace(/^\//, "")}.html`);

export function sitemap(pages: PageSeo[]) {
  const imageFor = new Map<string, string[]>();
  for (const p of products) imageFor.set(`/product/${p.id}`, p.images);
  for (const a of artworks) imageFor.set(`/art/${a.id}`, [a.image]);

  const entries = pages
    .filter((page) => !page.noindex)
    .map((page) => {
      const images = (imageFor.get(page.path) ?? [])
        .map((src) => `\n    <image:image><image:loc>${attr(absoluteUrl(encodeURI(src)))}</image:loc></image:image>`)
        .join("");
      return [
        "  <url>",
        `    <loc>${attr(absoluteUrl(page.path))}</loc>`,
        page.lastModified ? `    <lastmod>${page.lastModified}</lastmod>` : "",
        page.priority !== undefined ? `    <priority>${page.priority.toFixed(1)}</priority>` : "",
        images ? images.slice(1) : "",
        "  </url>",
      ]
        .filter(Boolean)
        .join("\n");
    });

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${entries.join("\n")}
</urlset>
`;
}

export function buildAllPages() {
  const pages = allPages();
  const notFound: PageSeo = {
    ...NOT_FOUND_SEO,
    body: `<main><h1>Page not found</h1><p>${attr(NOT_FOUND_SEO.description)}</p><p><a href="/shop-crochet">Shop handmade crochet</a> · <a href="/art-gallery">Original art</a> · <a href="/">Home</a></p></main>`,
  };
  return { pages, notFound };
}
