import { Link } from "react-router-dom";
import { buildWhatsAppUrl, siteConfig } from "@/data/site";
import { openCookieSettings } from "@/lib/consent";
import { FlyingBirds, Scallop } from "@/components/craft";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "All crochet", to: "/shop-crochet" },
      { label: "Wearables", to: "/shop-crochet?category=wearables" },
      { label: "Accessories", to: "/shop-crochet?category=accessories" },
      { label: "Home decor", to: "/shop-crochet?category=home" },
      { label: "Original art", to: "/art-gallery" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Shipping and returns", to: "/shipping-returns" },
      { label: "Size guide", to: "/size-guide" },
      { label: "Track an order", to: "/order-tracking" },
      { label: "Contact us", to: "/contact" },
      { label: "Privacy policy", to: "/privacy-policy" },
      { label: "Terms and conditions", to: "/terms" },
    ],
  },
  {
    title: "Hunar Birds",
    links: [
      { label: "Our story", to: "/about" },
      { label: "Journal", to: "/journal" },
      { label: "Saved pieces", to: "/wishlist" },
    ],
  },
];

/** The Instagram link shows only once a real profile address is set in the admin. */
const hasInstagramProfile = /^https:\/\/(www\.)?instagram\.com\/[^/?#]+/.test(siteConfig.instagramUrl);

const SiteFooter = () => (
  <footer className="mt-auto">
    <Scallop color="hsl(var(--indigo))" side="up" />
    <div className="bg-indigo text-[hsl(var(--paper-light))]">
      <div className="page-max page-x pb-24 pt-16 md:pt-24">
        <div className="grid gap-14 lg:grid-cols-[1.15fr_2fr]">
          <div className="max-w-md">
            <p className="hand text-[28px] text-turmeric">psst… want something just for you?</p>
            <p className="mt-2 font-serif text-[38px] leading-[1.08] soft-serif md:text-[48px]">
              Tell us what you have in <em className="text-rose">mind</em>.
            </p>
            <p className="mt-5 text-[17px] leading-relaxed text-white/80">
              Sizes, colours, gifts and timelines are all settled in one
              WhatsApp chat before a single stitch is made.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl("Hi Hunar Birds! I would love to plan a piece with you.")}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-rose"
              >
                Chat on WhatsApp
              </a>
              <a
                href={`mailto:${siteConfig.email}`}
                className="btn border-[1.5px] border-white/50 text-white outline-dashed outline-[1.5px] -outline-offset-[6px] outline-white/30 hover:bg-white hover:text-indigo"
              >
                Email us
              </a>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-10 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="hand text-[26px] text-turmeric">{column.title}</p>
                <ul className="mt-2 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link to={link.to} className="inline-block py-1.5 text-[16px] text-white/80 transition-colors hover:text-white hover:underline hover:decoration-wavy hover:underline-offset-4">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-20 flex items-end gap-4 md:mt-24">
          <img
            src="/hunar-birds-logo-160.webp" width="160" height="160"
            alt=""
            className="h-[13vw] max-h-[160px] w-auto invert mix-blend-screen"
          />
          <p
            aria-hidden="true"
            className="select-none whitespace-nowrap font-serif text-[13vw] italic leading-[0.82] tracking-[-0.03em] text-rose soft-serif xl:text-[200px]"
          >
            Hunar Birds
          </p>
          <FlyingBirds className="absolute -top-6 right-[8%] hidden h-10 w-20 text-turmeric md:block" />
        </div>

        <div className="mt-10 flex flex-col gap-3 text-[15px] text-white/70 md:flex-row md:items-center md:justify-between">
          <p>
            © {new Date().getFullYear()} Hunar Birds · made by hand in {siteConfig.country}
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <button type="button" onClick={openCookieSettings} className="py-1.5 text-left hover:text-white">
              Cookie settings
            </button>
            {hasInstagramProfile && (
              <a href={siteConfig.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                Instagram
              </a>
            )}
            <a href={buildWhatsAppUrl("Hi Hunar Birds!")} target="_blank" rel="noopener noreferrer" className="hover:text-white">
              WhatsApp {siteConfig.whatsappDisplayNumber}
            </a>
          </div>
        </div>
      </div>
    </div>
  </footer>
);

export default SiteFooter;
