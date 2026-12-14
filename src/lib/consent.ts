/**
 * Cookie consent and Google Analytics.
 *
 * Analytics is off until two things are true: a GA4 measurement ID is set
 * (VITE_GA_MEASUREMENT_ID in Vercel) and the visitor pressed "Accept".
 * Without the ID the banner never appears, because the site sets no other cookies.
 */
const STORAGE_KEY = "hb-cookie-consent";
const SETTINGS_EVENT = "hb:cookie-settings";

export type Consent = "granted" | "denied";

export const GA_MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim() || "";
export const analyticsConfigured = /^G-[A-Z0-9]+$/.test(GA_MEASUREMENT_ID);

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function getConsent(): Consent | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    return null;
  }
}

let loaded = false;

function loadAnalytics() {
  if (loaded || !analyticsConfigured) return;
  loaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    // gtag.js reads the `arguments` object itself, so it must be pushed as is.
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag("js", new Date());
  // Page views are sent by hand on each route change (this is a single-page app).
  window.gtag("config", GA_MEASUREMENT_ID, { send_page_view: false });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
}

/** Removes the _ga cookies when someone changes their mind. */
function clearAnalyticsCookies() {
  const host = window.location.hostname;
  const domains = ["", host, `.${host}`, `.${host.replace(/^www\./, "")}`];
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!name.startsWith("_ga")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; Max-Age=0; path=/${domain ? `; domain=${domain}` : ""}`;
    }
  }
}

export function setConsent(value: Consent) {
  try {
    window.localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
  if (value === "granted") {
    loadAnalytics();
    trackPageView();
  } else {
    if (loaded) window.gtag?.("consent", "update", { analytics_storage: "denied" });
    clearAnalyticsCookies();
  }
}

/** Call once at start-up: loads analytics for visitors who already accepted. */
export function startAnalyticsIfAllowed() {
  if (getConsent() === "granted") loadAnalytics();
}

export function trackPageView() {
  if (!loaded || getConsent() !== "granted") return;
  window.gtag?.("event", "page_view", {
    page_location: window.location.href,
    page_path: window.location.pathname + window.location.search,
    page_title: document.title,
  });
}

export function openCookieSettings() {
  window.dispatchEvent(new Event(SETTINGS_EVENT));
}

export function onCookieSettings(callback: () => void) {
  window.addEventListener(SETTINGS_EVENT, callback);
  return () => window.removeEventListener(SETTINGS_EVENT, callback);
}
