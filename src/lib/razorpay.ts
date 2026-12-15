/**
 * Razorpay Standard Checkout in the browser.
 *
 * 1. Ask our server to create an order (the server sets the price).
 * 2. Open Razorpay's payment window for that order.
 * 3. Send Razorpay's answer back to our server, which checks the signature.
 * Only a payment the server has verified counts as paid.
 */
import { buildAbsoluteUrl } from "@/data/site";

const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

export interface ProductPaymentLine {
  id: string;
  quantity: number;
  size?: string;
  colour?: string;
}

export type PaymentRequest =
  | ({ kind: "product" } & ProductPaymentLine)
  | { kind: "art"; id: string; version: "original" | "print" }
  | { kind: "bag"; lines: ProductPaymentLine[] };

export interface PaidOrder {
  orderId: string;
  paymentId: string;
  amountPaise: number;
  label: string;
}

/** What went wrong, in words a customer can act on. `cancelled` means they closed the window themselves. */
export class PaymentError extends Error {
  constructor(
    message: string,
    readonly cancelled = false,
  ) {
    super(message);
  }
}

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: { description?: string; reason?: string };
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", callback: (response: RazorpayFailure) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

/* ------------------------------------------------------------------ */
/* Remembering payments, so a refresh cannot lead to paying twice      */
/* ------------------------------------------------------------------ */

const PAID_KEY = "hb-paid-orders";

/** One key per piece and choice, e.g. product:mitts:2:S/M:Cocoa */
const lineKey = (line: ProductPaymentLine) => [line.id, line.quantity, line.size ?? "", line.colour ?? ""].join(":");

export const paymentKey = (request: PaymentRequest) => {
  if (request.kind === "product") return `product:${lineKey(request)}`;
  if (request.kind === "art") return ["art", request.id, request.version].join(":");
  return `bag:${request.lines.map(lineKey).sort().join("|")}`;
};

function readPaid(): Record<string, PaidOrder> {
  try {
    return JSON.parse(window.localStorage.getItem(PAID_KEY) ?? "{}") as Record<string, PaidOrder>;
  } catch {
    return {};
  }
}

export function rememberedPayment(request: PaymentRequest): PaidOrder | null {
  return readPaid()[paymentKey(request)] ?? null;
}

function rememberPayment(request: PaymentRequest, order: PaidOrder) {
  try {
    window.localStorage.setItem(PAID_KEY, JSON.stringify({ ...readPaid(), [paymentKey(request)]: order }));
  } catch {
    /* storage full or blocked: the paid card still shows until the page is left */
  }
}

export function forgetPayment(request: PaymentRequest) {
  const paid = readPaid();
  delete paid[paymentKey(request)];
  try {
    window.localStorage.setItem(PAID_KEY, JSON.stringify(paid));
  } catch {
    /* ignore */
  }
}

/** Only one payment window at a time, even if two buttons are pressed. */
let paymentInProgress = false;

/** Loads checkout.js once, only when someone actually starts paying. */
function loadCheckoutScript() {
  if (window.Razorpay) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = CHECKOUT_SCRIPT;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        scriptPromise = null;
        script.remove();
        reject(new PaymentError("The payment window could not load. Check your connection and try again."));
      };
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

const REQUEST_TIMEOUT_MS = 20_000;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  let response: Response;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    throw new PaymentError(
      (error as Error).name === "AbortError"
        ? "This is taking too long. Please check your connection and try again."
        : "You seem to be offline. Check your connection and try again.",
    );
  } finally {
    window.clearTimeout(timer);
  }
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new PaymentError(data.error || "Something went wrong. Please try again.");
  return data;
}

interface CreatedOrder {
  order_id: string;
  amount: number;
  currency: string;
  key_id: string;
  label: string;
}

/** Runs the whole payment. Resolves only after our server has verified the payment. */
export async function payWithRazorpay(
  request: PaymentRequest,
  { onFailedAttempt }: { onFailedAttempt?: (reason: string) => void } = {},
): Promise<PaidOrder> {
  if (paymentInProgress) throw new PaymentError("A payment is already open. Finish or close it first.");
  paymentInProgress = true;
  try {
    return await runPayment(request, onFailedAttempt);
  } finally {
    paymentInProgress = false;
  }
}

async function runPayment(request: PaymentRequest, onFailedAttempt?: (reason: string) => void): Promise<PaidOrder> {
  const [order] = await Promise.all([postJson<CreatedOrder>("/api/create-order", request), loadCheckoutScript()]);
  const Razorpay = window.Razorpay;
  if (!Razorpay) throw new PaymentError("The payment window could not load. Please try again.");

  const response = await new Promise<RazorpaySuccess>((resolve, reject) => {
    const checkout = new Razorpay({
      key: order.key_id,
      order_id: order.order_id,
      amount: order.amount,
      currency: order.currency,
      name: "Hunar Birds",
      description: order.label,
      image: buildAbsoluteUrl("/hunar-birds-logo.png"),
      theme: { color: "#2C3A63" },
      handler: resolve,
      modal: {
        ondismiss: () => reject(new PaymentError("Payment cancelled. Nothing was charged.", true)),
      },
    });
    // Razorpay keeps its window open after a failed attempt so the customer can retry,
    // so a failure is reported but does not end the checkout.
    checkout.on("payment.failed", (failure) => {
      const reason = failure.error?.description || "The payment did not go through.";
      onFailedAttempt?.(reason);
    });
    checkout.open();
  });

  const paid: PaidOrder = {
    orderId: response.razorpay_order_id,
    paymentId: response.razorpay_payment_id,
    amountPaise: order.amount,
    label: order.label,
  };
  // Remember it before verifying: money has moved, so even if verification fails to reach us
  // the visitor sees the payment ID instead of being invited to pay again.
  rememberPayment(request, paid);
  await postJson<{ ok: true }>("/api/verify-payment", response);
  return paid;
}
