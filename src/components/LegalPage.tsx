import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { MessageCircle } from "lucide-react";
import { buildWhatsAppUrl, siteConfig } from "@/data/site";

export interface LegalSection {
  title: string;
  body: ReactNode[];
}

interface LegalPageProps {
  eyebrow: string;
  heading: ReactNode;
  intro: string;
  updated: string;
  sections: LegalSection[];
}

/** Shared layout for the privacy policy and the terms: plain sections, a date, and a way to ask. */
const LegalPage = ({ eyebrow, heading, intro, updated, sections }: LegalPageProps) => (
  <div className="page-max page-x py-16 md:py-24">
    <div className="mx-auto max-w-3xl">
      <p className="hand text-[26px] text-madder">{eyebrow}</p>
      <h1 className="mt-2 text-[44px] leading-[1.05] md:text-[64px]">{heading}</h1>
      <p className="mt-5 text-[17px] leading-relaxed">{intro}</p>
      <p className="mt-3 text-[15px] text-ink/70">Last updated {updated}</p>

      <nav aria-label="On this page" className="mt-10 rounded-[20px] border-[1.5px] border-dashed border-ink/30 p-6">
        <p className="text-[15px] font-semibold">On this page</p>
        <ol className="mt-3 grid gap-1.5 text-[15px] sm:grid-cols-2">
          {sections.map((section, index) => (
            <li key={section.title}>
              <a href={`#section-${index + 1}`} className="link-underline">
                {index + 1}. {section.title}
              </a>
            </li>
          ))}
        </ol>
      </nav>

      <div className="mt-10 space-y-10">
        {sections.map((section, index) => (
          <section key={section.title} id={`section-${index + 1}`} className="scroll-mt-28">
            <h2 className="text-[28px] md:text-[32px]">
              {index + 1}. {section.title}
            </h2>
            <div className="mt-3 space-y-3 text-[16px] leading-relaxed text-ink/90">
              {section.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-14 rounded-[20px] bg-paper-light p-6 md:p-8">
        <h2 className="text-[26px]">Questions about this page?</h2>
        <p className="mt-2 text-[16px] leading-relaxed">
          Write to <a href={`mailto:${siteConfig.email}`} className="link-underline">{siteConfig.email}</a> or message us on
          WhatsApp at {siteConfig.whatsappDisplayNumber}.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a
            href={buildWhatsAppUrl("Hi Hunar Birds! I have a question about your policies.")}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-stitch"
          >
            <MessageCircle className="h-5 w-5" /> Ask on WhatsApp
          </a>
          <Link to="/shipping-returns" className="btn-outline-stitch">
            Shipping and returns
          </Link>
        </div>
      </div>
    </div>
  </div>
);

export default LegalPage;
