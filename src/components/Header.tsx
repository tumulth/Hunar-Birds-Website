import { Fragment, useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Heart, Menu, ShoppingBag, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { buildWhatsAppUrl } from "@/data/site";
import { useShopActions } from "@/context/ShopActionsContext";
import { CrochetFlower, StitchLine } from "@/components/craft";
import { cn } from "@/lib/utils";

const leftLinks = [
  { label: "Shop crochet", to: "/shop-crochet" },
  { label: "Original art", to: "/art-gallery" },
  { label: "Our story", to: "/about" },
];

const rightLinks = [
  { label: "Journal", to: "/journal" },
  { label: "Contact", to: "/contact" },
];

const shopShortcuts = [
  { label: "Wearables", to: "/shop-crochet?category=wearables" },
  { label: "Accessories", to: "/shop-crochet?category=accessories" },
  { label: "Home decor", to: "/shop-crochet?category=home" },
  { label: "Ready to ship", to: "/shop-crochet?availability=ready-to-ship" },
];

const announcements = [
  "Every piece is crocheted by hand in India",
  "Most wearables can be made to your measurements",
  "Tracked shipping across India, packed with care",
];

const AnnouncementRibbon = () => {
  const run = (hidden: boolean) => (
    <div aria-hidden={hidden} className="flex shrink-0 items-center">
      {[...announcements, ...announcements].map((message, index) => (
        <Fragment key={`${message}-${index}`}>
          <span className="whitespace-nowrap px-6 text-[15px] font-medium">{message}</span>
          <CrochetFlower className="h-4 w-4 shrink-0 text-turmeric" />
        </Fragment>
      ))}
    </div>
  );

  return (
    <div className="relative overflow-hidden bg-indigo text-[hsl(var(--paper-light))]">
      <p className="sr-only">{announcements.join(". ")}</p>
      <div className="flex h-10 w-max animate-marquee items-center hover:[animation-play-state:paused]">
        {run(true)}
        {run(true)}
      </div>
    </div>
  );
};

const navClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative py-2 text-[16px] font-medium transition-colors hover:text-madder",
    isActive && "text-madder",
  );

const CountDot = ({ count }: { count: number }) =>
  count > 0 ? (
    <span className="absolute -right-0.5 -top-0.5 grid h-[19px] min-w-[19px] place-items-center rounded-full bg-madder px-1 text-[11px] font-bold text-white">
      {count}
    </span>
  ) : null;

const Header = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const { favoriteCount, inquiryCount } = useShopActions();
  const customOrderUrl = buildWhatsAppUrl("Hi Hunar Birds! I would love help with a custom order.");

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <AnnouncementRibbon />
      <header className="sticky top-0 z-50 bg-paper/95 backdrop-saturate-150">
        <div className="page-max page-x grid h-[68px] grid-cols-[1fr_auto_1fr] items-center gap-4 md:h-[84px]">
          <div className="flex items-center">
            <button
              className="-ml-2 grid h-11 w-11 place-items-center lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" strokeWidth={1.7} />
            </button>
            <nav className="hidden items-center gap-8 lg:flex" aria-label="Shop">
              {leftLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <Link to="/" className="flex items-center gap-2.5" aria-label="Hunar Birds home">
            <img src="/hunar-birds-logo-160.webp" width="160" height="160" alt="" className="h-10 w-auto mix-blend-multiply md:h-12" />
            <span className="hidden font-serif text-[28px] italic leading-none soft-serif sm:inline md:text-[32px]">
              Hunar Birds
            </span>
          </Link>

          <div className="flex items-center justify-end gap-1 md:gap-6">
            <nav className="hidden items-center gap-8 lg:flex" aria-label="More">
              {rightLinks.map((link) => (
                <NavLink key={link.to} to={link.to} className={navClass}>
                  {link.label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center">
              <Link
                to="/wishlist"
                aria-label={`Saved pieces, ${favoriteCount} saved`}
                className="relative hidden h-11 w-11 place-items-center transition-colors hover:text-madder sm:grid"
              >
                <Heart className="h-[22px] w-[22px]" strokeWidth={1.6} />
                <CountDot count={favoriteCount} />
              </Link>
              <Link
                to="/inquiry-bag"
                aria-label={`Bag, ${inquiryCount} pieces`}
                className="relative grid h-11 w-11 place-items-center transition-colors hover:text-madder"
              >
                <ShoppingBag className="h-[22px] w-[22px]" strokeWidth={1.6} />
                <CountDot count={inquiryCount} />
              </Link>
            </div>
          </div>
        </div>
        <StitchLine className="text-madder/50" />
      </header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-menu"
            className="fixed inset-0 z-[70] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close menu"
              className="absolute inset-0 bg-ink/40"
              onClick={() => setMobileOpen(false)}
            />
            <motion.nav
              aria-label="Mobile"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex h-full w-[86%] max-w-sm flex-col overflow-y-auto bg-paper"
            >
              <div className="flex h-[68px] items-center justify-between px-4">
                <span className="flex items-center gap-2">
                  <img src="/hunar-birds-logo-160.webp" width="160" height="160" alt="" className="h-9 w-auto mix-blend-multiply" />
                  <span className="font-serif text-[26px] italic soft-serif">Hunar Birds</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="grid h-11 w-11 place-items-center"
                >
                  <X className="h-6 w-6" strokeWidth={1.7} />
                </button>
              </div>
              <StitchLine className="text-madder/50" />

              <div className="flex flex-col px-4 pt-3">
                {[...leftLinks, ...rightLinks].map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="py-2.5 font-serif text-[34px] leading-tight soft-serif transition-colors hover:text-madder"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>

              <div className="mx-4 mt-6 rounded-2xl bg-paper-deep p-5">
                <p className="hand text-[24px] text-madder">shop by…</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {shopShortcuts.map((item) => (
                    <Link key={item.to} to={item.to} className="pill bg-paper-light">
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>

              <div className="mt-auto space-y-3 p-4">
                <a href={customOrderUrl} target="_blank" rel="noopener noreferrer" className="btn-stitch w-full">
                  Plan a custom piece on WhatsApp
                </a>
                <div className="grid grid-cols-2 gap-3">
                  <Link to="/wishlist" className="btn-outline-stitch px-3">
                    Saved {favoriteCount > 0 ? `(${favoriteCount})` : ""}
                  </Link>
                  <Link to="/inquiry-bag" className="btn-outline-stitch px-3">
                    Bag {inquiryCount > 0 ? `(${inquiryCount})` : ""}
                  </Link>
                </div>
              </div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
