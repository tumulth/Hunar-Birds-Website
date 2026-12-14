import { useEffect } from "react";
import { absoluteUrl, DEFAULT_SOCIAL_IMAGE, SITE_NAME, type PageSeo } from "@/seo/meta";

/**
 * Keeps the page's title, description, canonical link, link-preview tags and structured data
 * in step with the page on screen. The build writes the same values into each page's HTML
 * (see src/seo/meta.ts), so this only matters as the visitor moves between pages.
 */
export interface SeoOptions {
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
  /** Defaults to `path`, then to the current address. */
  pathname?: string;
  path?: string;
  schema?: Record<string, unknown> | Array<Record<string, unknown>>;
  noindex?: boolean;
}

function upsertMeta(attribute: "name" | "property", key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement("link");
    link.setAttribute("rel", "canonical");
    document.head.appendChild(link);
  }
  link.setAttribute("href", href);
}

export function useSeo(options: SeoOptions | PageSeo) {
  const { title, description, image = DEFAULT_SOCIAL_IMAGE, imageAlt, schema, noindex } = options;
  const pathname = ("pathname" in options && options.pathname) || options.path;
  const schemaKey = JSON.stringify(schema ?? null);

  useEffect(() => {
    const url = absoluteUrl(pathname ?? window.location.pathname);
    const imageUrl = absoluteUrl(image);

    document.title = title;
    upsertMeta("name", "description", description);
    upsertMeta("name", "robots", noindex ? "noindex, follow" : "index, follow, max-image-preview:large");
    upsertMeta("property", "og:site_name", SITE_NAME);
    upsertMeta("property", "og:title", title);
    upsertMeta("property", "og:description", description);
    upsertMeta("property", "og:type", "website");
    upsertMeta("property", "og:url", url);
    upsertMeta("property", "og:image", imageUrl);
    upsertMeta("property", "og:image:alt", imageAlt ?? title);
    upsertMeta("name", "twitter:card", "summary_large_image");
    upsertMeta("name", "twitter:title", title);
    upsertMeta("name", "twitter:description", description);
    upsertMeta("name", "twitter:image", imageUrl);
    upsertCanonical(url);

    const scriptId = "route-structured-data";
    const existingScript = document.getElementById(scriptId);
    if (schema) {
      const script = existingScript ?? document.createElement("script");
      script.id = scriptId;
      script.setAttribute("type", "application/ld+json");
      script.textContent = schemaKey;
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }
    // schemaKey stands in for schema, so a new object with the same content does not re-run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [description, image, imageAlt, pathname, schemaKey, title, noindex]);
}
