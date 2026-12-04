import siteData from "@/content/site.json";
import type { SiteRecord } from "@/content/schema";

/** Edited from /admin › Site details. */
export const siteConfig: SiteRecord = siteData as SiteRecord;

export function buildAbsoluteUrl(path = "/") {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteConfig.url}${normalizedPath}`;
}

export function buildWhatsAppUrl(message: string) {
  return `https://wa.me/${siteConfig.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function buildUpiPaymentUrl(amountInr: number, note = "Hunar Birds order") {
  if (!siteConfig.upiId) {
    return "";
  }

  const params = new URLSearchParams({
    pa: siteConfig.upiId,
    pn: siteConfig.name,
    am: amountInr.toString(),
    cu: "INR",
    tn: note,
  });

  return `upi://pay?${params.toString()}`;
}
