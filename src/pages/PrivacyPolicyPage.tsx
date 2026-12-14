import { Link } from "react-router-dom";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { siteConfig } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { openCookieSettings } from "@/lib/consent";
import { STATIC_PAGES } from "@/seo/meta";

const external = (href: string, label: string) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="link-underline">
    {label}
  </a>
);

const sections: LegalSection[] = [
  {
    title: "Who we are",
    body: [
      <>
        This website, {siteConfig.url.replace(/^https?:\/\//, "")}, is run by Hunar Birds, a small studio in{" "}
        {siteConfig.country} that makes handmade crochet and original art. When this policy says &ldquo;we&rdquo; or
        &ldquo;us&rdquo;, it means Hunar Birds. You can reach us at {siteConfig.email} or on WhatsApp at{" "}
        {siteConfig.whatsappDisplayNumber}.
      </>,
    ],
  },
  {
    title: "What we collect, and why",
    body: [
      <>
        <strong>Browsing the shop.</strong> You do not need an account. The pieces you save and the pieces in your bag are
        kept in your own browser&rsquo;s storage on your device. They are not sent to us.
      </>,
      <>
        <strong>Ordering on WhatsApp or by email.</strong> When you message us, we receive your name, phone number or email
        address, and what you choose to send, such as sizes, colours and your delivery address. We use this only to make,
        deliver and support your order. The contact form on this website does not send anything to us; it opens WhatsApp
        with your message filled in, and you decide whether to send it.
      </>,
      <>
        <strong>Paying online.</strong> Online payments are handled by Razorpay. You enter your card, UPI or bank details
        with Razorpay, not with us, and we never see them. We receive the payment ID, the amount, the piece you paid for, and
        the contact details you give Razorpay. Razorpay&rsquo;s own{" "}
        {external("https://razorpay.com/privacy/", "privacy policy")} applies to the details you give them.
      </>,
      <>
        <strong>Visit statistics.</strong> Only if you accept cookies, we use Google Analytics to count visits and see which
        pages are useful: the pages viewed, the kind of device and browser, and an approximate location. If you decline, it
        is not loaded at all.
      </>,
      <>
        <strong>Website hosting.</strong> The website is hosted by Vercel, whose servers keep short technical logs (such as
        IP address and the page requested) to keep the site running and secure.
      </>,
    ],
  },
  {
    title: "Cookies",
    body: [
      <>
        The shop works without cookies. Google Analytics cookies are set only after you choose &ldquo;Accept&rdquo; in the
        cookie banner. You can change your choice at any time:{" "}
        <button type="button" onClick={openCookieSettings} className="link-underline font-semibold">
          open cookie settings
        </button>
        .
      </>,
    ],
  },
  {
    title: "Who we share it with",
    body: [
      "We share your name, phone number and address with the courier that delivers your parcel, and payment details are handled by Razorpay as described above.",
      "We do not sell your personal information, and we do not share it for advertising.",
    ],
  },
  {
    title: "How long we keep it",
    body: [
      "We keep order conversations and payment records for as long as we need them to complete and support your order, and for as long as Indian tax and accounting rules require. You can clear your saved pieces and bag at any time by clearing your browser's storage for this site.",
    ],
  },
  {
    title: "Your choices and rights",
    body: [
      <>
        You can ask us what information we hold about you, ask us to correct it, or ask us to delete it where we are not
        required to keep it, in line with Indian law, including the Digital Personal Data Protection Act, 2023. Write to{" "}
        {siteConfig.email} and we will reply.
      </>,
    ],
  },
  {
    title: "Changes to this policy",
    body: [
      <>
        If we change how we use information, we will update this page and its date. The{" "}
        <Link to="/terms" className="link-underline">
          terms and conditions
        </Link>{" "}
        explain how orders, payment and delivery work.
      </>,
    ],
  },
];

const PrivacyPolicyPage = () => {
  useSeo(STATIC_PAGES["/privacy-policy"]);
  return (
    <LegalPage
      eyebrow="the small print"
      heading={
        <>
          Privacy <em>policy</em>
        </>
      }
      intro="What we learn about you when you browse, order or pay, and what we do with it. In short: only what we need to make and send your piece."
      updated="14 December 2026"
      sections={sections}
    />
  );
};

export default PrivacyPolicyPage;
