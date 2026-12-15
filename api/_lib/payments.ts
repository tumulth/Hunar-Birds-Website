import { readFileSync } from "node:fs";
import path from "node:path";
import Razorpay from "razorpay";

/**
 * Online payments with Razorpay Standard Checkout.
 *
 * The price is always looked up here, on the server, from the same content files
 * the website shows. The browser only says which piece and which choices; it can
 * never set the amount it is charged.
 */

export interface PaymentConfig {
  keyId: string;
  keySecret: string;
}

/** Reads the keys from environment variables (set in Vercel › Settings › Environment Variables). */
export function paymentConfig(): { config?: PaymentConfig; problem?: string } {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? "";
  if (!keyId || !keySecret) {
    return { problem: "Online payment is not set up yet. Please order on WhatsApp for now." };
  }
  return { config: { keyId, keySecret } };
}

export const razorpayClient = (config: PaymentConfig) =>
  new Razorpay({ key_id: config.keyId, key_secret: config.keySecret });

/* ------------------------------------------------------------------ */
/* What is being paid for                                              */
/* ------------------------------------------------------------------ */

interface ProductRow {
  id: string;
  name: string;
  priceInr: number;
  sizes: string[];
  colorOptions: string[];
  stockStatus: "ready-to-ship" | "limited-ready" | "made-to-order";
}

interface ArtworkRow {
  id: string;
  title: string;
  originalPrice: number;
  printPrice: number;
}

function readContent<T>(file: string): T[] {
  const full = path.join(process.cwd(), "src", "content", file);
  return JSON.parse(readFileSync(full, "utf8")) as T[];
}

export const MAX_QUANTITY = 20;

const text = (value: unknown, max = 80) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const isCustom = (choice: string) => /^custom\b/i.test(choice);

export interface PricedItem {
  label: string;
  unitPriceInr: number;
  quantity: number;
  notes: Record<string, string>;
}

export const MAX_BAG_LINES = 10;

/** One crochet piece with its choices, checked against the shop's own data. */
function priceProduct(body: Record<string, unknown>, catalogue: ProductRow[]): { item?: PricedItem; problem?: string } {
  const id = text(body.id, 80);
  if (!id) return { problem: "Say which piece you are paying for." };
  {
    const product = catalogue.find((row) => row.id === id);
    if (!product) return { problem: "That piece is not in the shop any more." };
    if (product.stockStatus === "made-to-order") {
      return { problem: "This piece is made to order, so we confirm the size and colours on WhatsApp before you pay." };
    }

    const quantity = Number(body.quantity ?? 1);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { problem: `Choose a quantity from 1 to ${MAX_QUANTITY}.` };
    }

    const size = text(body.size);
    if (product.sizes.length > 0) {
      if (!size) return { problem: "Choose a size first." };
      if (!product.sizes.includes(size)) return { problem: "That size is not offered for this piece." };
      if (isCustom(size)) return { problem: "Custom sizes are confirmed on WhatsApp before you pay." };
    }

    const colour = text(body.colour);
    if (product.colorOptions.length > 1) {
      if (!colour) return { problem: "Choose a colour first." };
      if (!product.colorOptions.includes(colour)) return { problem: "That colour is not offered for this piece." };
      if (isCustom(colour)) return { problem: "Custom colours are confirmed on WhatsApp before you pay." };
    }

    const notes: Record<string, string> = { piece: product.name, piece_id: product.id, quantity: String(quantity) };
    if (size) notes.size = size;
    if (colour || product.colorOptions.length === 1) notes.colour = colour || product.colorOptions[0];
    return { item: { label: product.name, unitPriceInr: product.priceInr, quantity, notes } };
  }
}

/** The bag: several pieces in one payment, priced line by line. Shipping is added once by the caller. */
function priceBag(body: Record<string, unknown>): { item?: PricedItem; problem?: string } {
  const lines = Array.isArray(body.lines) ? body.lines : [];
  if (lines.length === 0) return { problem: "Your bag is empty." };
  if (lines.length > MAX_BAG_LINES) {
    return { problem: `Online payment takes up to ${MAX_BAG_LINES} different pieces at once. Please send a bigger bag on WhatsApp.` };
  }

  const catalogue = readContent<ProductRow>("products.json");
  const priced: PricedItem[] = [];
  for (const raw of lines) {
    const line = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
    const { item, problem } = priceProduct(line, catalogue);
    if (!item) {
      const name = catalogue.find((row) => row.id === text(line.id, 80))?.name;
      return { problem: name ? `${name}: ${problem}` : problem };
    }
    priced.push(item);
  }

  const pieces = priced.reduce((sum, item) => sum + item.quantity, 0);
  const totalInr = priced.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
  // Razorpay keeps at most 15 notes of 256 characters; one note per line fits (10 lines + 3 totals).
  const notes: Record<string, string> = { pieces: String(pieces) };
  priced.forEach((item, index) => {
    notes[`line_${index + 1}`] = [
      `${item.notes.piece} x${item.quantity}`,
      item.notes.size && `size ${item.notes.size}`,
      item.notes.colour && `colour ${item.notes.colour}`,
      `id ${item.notes.piece_id}`,
    ]
      .filter(Boolean)
      .join(", ")
      .slice(0, 250);
  });

  const label =
    priced.length === 1 && pieces === 1
      ? priced[0].label
      : `${pieces} pieces: ${priced.map((item) => item.label).join(", ")}`.slice(0, 120);
  return { item: { label, unitPriceInr: totalInr, quantity: 1, notes } };
}

/** Turns what the browser asked for into a priced item, or explains why it cannot be paid online. */
export function priceRequest(body: Record<string, unknown>): { item?: PricedItem; problem?: string } {
  const kind = text(body.kind, 10);
  if (kind === "bag") return priceBag(body);
  if (kind === "product") return priceProduct(body, readContent<ProductRow>("products.json"));

  const id = text(body.id, 80);
  if (!id) return { problem: "Say which piece you are paying for." };

  if (kind === "art") {
    const artwork = readContent<ArtworkRow>("artworks.json").find((row) => row.id === id);
    if (!artwork) return { problem: "That painting is not in the gallery any more." };
    const version = text(body.version, 10);
    if (version !== "original" && version !== "print") return { problem: "Choose the original or a print." };
    const original = version === "original";
    return {
      item: {
        label: `${artwork.title} (${original ? "original painting" : "fine art print"})`,
        unitPriceInr: original ? artwork.originalPrice : artwork.printPrice,
        quantity: 1,
        notes: { piece: artwork.title, piece_id: artwork.id, version, quantity: "1" },
      },
    };
  }

  return { problem: "Say which piece you are paying for." };
}

/** Razorpay errors carry the HTTP status of Razorpay's own answer. */
export function razorpayStatus(error: unknown): number | undefined {
  const status = (error as { statusCode?: unknown })?.statusCode;
  return typeof status === "number" ? status : undefined;
}
