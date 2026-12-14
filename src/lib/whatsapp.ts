/**
 * Every WhatsApp message the website pre-fills, in one place.
 *
 * Each message names the piece in bold, repeats what the customer chose (size,
 * colour, quantity, print or original) and ends with a link to the piece, so
 * both the customer and the maker can see exactly what the chat is about.
 * WhatsApp shows *text between asterisks* in bold.
 */
import type { Artwork } from "@/data/artworks";
import { formatPrice, type Product } from "@/data/catalog";
import { buildAbsoluteUrl, buildWhatsAppUrl } from "@/data/site";

export const productLink = (product: Pick<Product, "id">) => buildAbsoluteUrl(`/product/${product.id}`);
export const artLink = (artwork: Pick<Artwork, "id">) => buildAbsoluteUrl(`/art/${artwork.id}`);

const join = (lines: Array<string | false | null | undefined>) =>
  lines
    .filter((line): line is string => typeof line === "string")
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

function availability(product: Pick<Product, "stockStatus" | "leadTime">) {
  if (product.stockStatus === "ready-to-ship") return "Ready to ship";
  if (product.stockStatus === "limited-ready") return "Limited ready stock";
  return `Made to order (${product.leadTime})`;
}

const isCustom = (choice: string) => /^custom\b/i.test(choice.trim());

/** "Custom fit" alone does not say what happens next, so the line says it. */
const sizeText = (size: string) => (isCustom(size) ? `${size} (I will share my measurements)` : size);
const colourText = (colour: string) => (isCustom(colour) ? `${colour} (I will share the colours I would like)` : colour);

function priceLine(priceInr: number, quantity: number) {
  return quantity > 1
    ? `Price: ${formatPrice(priceInr)} each (${formatPrice(priceInr * quantity)} for ${quantity})`
    : `Price: ${formatPrice(priceInr)}`;
}

/* ------------------------------------------------------------------ */
/* Crochet pieces                                                      */
/* ------------------------------------------------------------------ */

export interface PieceChoice {
  product: Product;
  quantity?: number;
  size?: string;
  colour?: string;
}

/** "Order on WhatsApp" on a piece's page. */
export function productOrderMessage({ product, quantity = 1, size, colour }: PieceChoice) {
  const needsSize = product.sizes.length > 0 && !size;
  const ask =
    product.stockStatus === "made-to-order"
      ? "Could you confirm when it can be ready and how I can pay?"
      : "Could you confirm it is available and how I can pay?";
  return join([
    "Hi Hunar Birds! I would like to order this piece:",
    "",
    `*${product.name}*`,
    priceLine(product.priceInr, quantity),
    size ? `Size: ${sizeText(size)}` : needsSize ? "Size: please help me choose" : null,
    colour ? `Colour: ${colourText(colour)}` : product.colorOptions.length > 1 ? "Colour: please share the options" : null,
    `Quantity: ${quantity}`,
    `Availability: ${availability(product)}`,
    productLink(product),
    "",
    ask,
  ]);
}

/** "Talk to the Maker" while looking at a piece: names it, then leaves room for the question. */
export function productQuestionMessage(product: Product) {
  return join([
    "Hi Hunar Birds! I have a question about this piece:",
    "",
    `*${product.name}* (${formatPrice(product.priceInr)})`,
    productLink(product),
    "",
    "My question:",
  ]);
}

/* ------------------------------------------------------------------ */
/* Paintings                                                           */
/* ------------------------------------------------------------------ */

/** Paintings still carry the placeholder words "Original painting" / "Fine art print"; only a real detail earns a line. */
const realDetail = (label: string, value: string, placeholder: string) =>
  value.trim() && value.trim().toLowerCase() !== placeholder.toLowerCase() ? `${label}: ${value.trim()}` : null;

export function artOrderMessage(artwork: Artwork, choice: "original" | "print") {
  const original = choice === "original";
  return join([
    `Hi Hunar Birds! I would like to buy ${original ? "the original painting" : "a fine art print"}:`,
    "",
    `*${artwork.title}*`,
    original ? `Original painting: ${formatPrice(artwork.originalPrice)}` : `Fine art print: ${formatPrice(artwork.printPrice)}`,
    original ? realDetail("Medium", artwork.medium, "Original painting") : realDetail("Print size", artwork.printSize, "Fine art print"),
    artLink(artwork),
    "",
    original
      ? "Could you confirm it is still available, and share delivery and payment details?"
      : "Could you confirm the delivery time and how I can pay?",
  ]);
}

export function artQuestionMessage(artwork: Artwork) {
  return join([
    "Hi Hunar Birds! I have a question about this painting:",
    "",
    `*${artwork.title}* (original ${formatPrice(artwork.originalPrice)}, print ${formatPrice(artwork.printPrice)})`,
    artLink(artwork),
    "",
    "My question:",
  ]);
}

/* ------------------------------------------------------------------ */
/* The bag (several pieces in one message)                              */
/* ------------------------------------------------------------------ */

export interface BagLine {
  product: Product;
  quantity: number;
  size?: string;
  color?: string;
}

export function bagMessage(lines: BagLine[], intent: "order" | "pay" = "order") {
  if (lines.length === 0) return "Hi Hunar Birds! I would like to place an order.";
  const total = lines.reduce((sum, line) => sum + line.product.priceInr * line.quantity, 0);
  const items = lines.flatMap((line, index) => [
    `${index + 1}. *${line.product.name}*`,
    [
      `Qty ${line.quantity}`,
      line.size ? `Size: ${sizeText(line.size)}` : null,
      line.color ? `Colour: ${colourText(line.color)}` : null,
      `${formatPrice(line.product.priceInr)} each`,
    ]
      .filter(Boolean)
      .join(" · "),
    productLink(line.product),
    "",
  ]);
  return join([
    `Hi Hunar Birds! ${intent === "pay" ? "I am ready to pay for" : "I would like to order"} ${
      lines.length === 1 ? "this piece" : `these ${lines.length} pieces`
    }:`,
    "",
    ...items,
    `Total before shipping: ${formatPrice(total)}`,
    "",
    intent === "pay"
      ? "Please send the payment link (Razorpay or UPI) with the final total including shipping."
      : "Could you confirm availability, the final total with shipping, and how I can pay?",
  ]);
}

/* ------------------------------------------------------------------ */
/* After paying online                                                  */
/* ------------------------------------------------------------------ */

export interface PaidChoice {
  label: string;
  amountInr: number;
  shippingInr: number;
  paymentId: string;
  link: string;
  details?: Array<string | false | null | undefined>;
}

/** Sent after a verified Razorpay payment, so the maker can match it and get the delivery address. */
export function paidOrderMessage({ label, amountInr, shippingInr, paymentId, link, details = [] }: PaidChoice) {
  return join([
    "Hi Hunar Birds! I have paid online for this piece:",
    "",
    `*${label}*`,
    ...details,
    `Paid: ${formatPrice(amountInr)} (includes ${formatPrice(shippingInr)} shipping)`,
    `Razorpay payment ID: ${paymentId}`,
    link,
    "",
    "My delivery address:",
  ]);
}

/* ------------------------------------------------------------------ */
/* Ready-made links                                                     */
/* ------------------------------------------------------------------ */

export const whatsAppLink = buildWhatsAppUrl;
