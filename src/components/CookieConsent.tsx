import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  analyticsConfigured,
  getConsent,
  onCookieSettings,
  setConsent,
  startAnalyticsIfAllowed,
  trackPageView,
  type Consent,
} from "@/lib/consent";

/**
 * The cookie banner. It asks once (only when analytics is set up), remembers the answer,
 * and can be reopened from "Cookie settings" in the footer or the privacy policy.
 * Also sends a page view on each page change for visitors who accepted.
 */
const CookieConsent = () => {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    startAnalyticsIfAllowed();
    if (analyticsConfigured && getConsent() === null) setOpen(true);
    return onCookieSettings(() => setOpen(true));
  }, []);

  useEffect(() => {
    // Wait a moment so the new page has set its title.
    const timer = window.setTimeout(trackPageView, 300);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  if (!open) return null;

  const choose = (value: Consent) => {
    setConsent(value);
    setOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      aria-describedby="cookie-text"
      className="fixed inset-x-3 bottom-3 z-[70] rounded-[20px] border-[1.5px] border-dashed border-ink/40 bg-paper-light p-5 shadow-[0_18px_40px_-18px_hsl(var(--ink)/0.45)] sm:inset-x-auto sm:left-5 sm:bottom-5 sm:max-w-[420px]"
    >
      <p id="cookie-title" className="hand text-[26px] leading-none text-madder">
        a quick question
      </p>
      <p id="cookie-text" className="mt-2 text-[15px] leading-relaxed">
        May we use cookies to count visits with Google Analytics? It helps us see which pieces people like. The shop works
        the same either way.{" "}
        <Link to="/privacy-policy" className="link-underline">
          Privacy policy
        </Link>
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => choose("denied")} className="btn-outline-stitch min-h-11 px-4">
          No thanks
        </button>
        <button type="button" onClick={() => choose("granted")} className="btn-stitch min-h-11 px-4">
          Accept
        </button>
      </div>
      {!analyticsConfigured && (
        <p className="mt-3 text-[13px] text-ink/70">Analytics is not switched on yet, so no cookies are set either way.</p>
      )}
    </div>
  );
};

export default CookieConsent;
