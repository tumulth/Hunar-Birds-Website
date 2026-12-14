import { Link } from "react-router-dom";
import LegalPage, { type LegalSection } from "@/components/LegalPage";
import { formatPrice } from "@/data/catalog";
import { siteConfig } from "@/data/site";
import { useSeo } from "@/hooks/useSeo";
import { SHIPPING_FEE_INR } from "@/lib/shipping";
import { STATIC_PAGES } from "@/seo/meta";

const sections: LegalSection[] = [
  {
    title: "About these terms",
    body: [
      `These terms apply when you buy from ${siteConfig.url.replace(/^https?:\/\//, "")}, run by Hunar Birds in ${siteConfig.country}. By placing an order, on this website or on WhatsApp, you agree to them.`,
    ],
  },
  {
    title: "Handmade pieces",
    body: [
      "Every piece is made by hand, so small differences in stitch, size and shade from the photos are part of the craft and are not defects. Colours can also look slightly different on different screens.",
    ],
  },
  {
    title: "Prices and shipping",
    body: [
      `Prices are in Indian rupees (INR). Shipping within ${siteConfig.country} is ${formatPrice(SHIPPING_FEE_INR)} per order unless we tell you a different amount before you pay. The total is always shown or confirmed before you pay.`,
    ],
  },
  {
    title: "Placing an order",
    body: [
      "Made-to-order and custom pieces start only after we have agreed the size, colours and timeline with you on WhatsApp. Pieces marked ready to ship can also be paid for online on their page.",
      "Your order is accepted once your payment is confirmed. If we cannot make or send a piece after you have paid, we will tell you and refund the full amount.",
      "For a custom fit, please measure carefully using our size guide. We make the piece to the measurements you approve.",
    ],
  },
  {
    title: "Payment",
    body: [
      <>
        Online payments are processed securely by Razorpay (UPI, cards and netbanking). {siteConfig.securePaymentNote} We do
        not store your card or bank details.
      </>,
    ],
  },
  {
    title: "Delivery",
    body: [
      <>
        We ship across {siteConfig.country} with tracking and share the tracking details once the parcel is booked. Making and
        delivery times are estimates; we will keep you updated if anything changes. See{" "}
        <Link to="/shipping-returns" className="link-underline">
          shipping and returns
        </Link>{" "}
        for the details.
      </>,
    ],
  },
  {
    title: "Returns and damaged pieces",
    body: [
      siteConfig.returnPolicyNote,
      "Because made-to-order pieces are made to your approved size and colours, general returns are limited. If a piece arrives damaged or different from what was agreed, contact us within 48 hours of delivery with clear photos and your order details, and we will put it right.",
    ],
  },
  {
    title: "Our designs and photos",
    body: [
      "The designs, photographs, paintings and text on this website belong to Hunar Birds. Buying a print or an original painting gives you the artwork itself, not the right to copy or reproduce it.",
    ],
  },
  {
    title: "Responsibility",
    body: [
      "We take care with every order. Where the law allows, our responsibility for any order is limited to the amount you paid for it. Nothing in these terms limits your rights as a consumer under Indian law.",
    ],
  },
  {
    title: "Governing law",
    body: ["These terms are governed by the laws of India."],
  },
];

const TermsPage = () => {
  useSeo(STATIC_PAGES["/terms"]);
  return (
    <LegalPage
      eyebrow="before you order"
      heading={
        <>
          Terms &amp; <em>conditions</em>
        </>
      }
      intro="How ordering, paying and delivery work at Hunar Birds, written plainly."
      updated="14 December 2026"
      sections={sections}
    />
  );
};

export default TermsPage;
