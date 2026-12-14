import { randomBytes } from "node:crypto";
import { bodyObject, clientIp, methodNotAllowed, send, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { rateLimited, withTimeout } from "./_lib/rateLimit.js";
import { SHIPPING_FEE_INR } from "../src/lib/shipping.js";
import { paymentConfig, priceRequest, razorpayClient, razorpayStatus } from "./_lib/payments.js";

const MIN_AMOUNT_PAISE = 100;
/** A real shopper starts a handful of payments at most; this leaves plenty of room for retries. */
const ORDERS_PER_10_MINUTES = 12;
const RAZORPAY_TIMEOUT_MS = 10_000;

/**
 * POST /api/create-order
 * Body: { kind: "product", id, quantity, size?, colour? } or { kind: "art", id, version: "original" | "print" }
 * Answer: { order_id, amount, currency, key_id, label, shipping }
 * The amount is the piece price times the quantity, plus one flat shipping charge.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");

  const limit = rateLimited(`order:${clientIp(req)}`, ORDERS_PER_10_MINUTES, 10 * 60 * 1000);
  if (limit.limited) {
    res.setHeader("Retry-After", String(limit.retryAfterSeconds));
    return send(res, 429, { error: "Too many payment attempts. Please wait a few minutes, or order on WhatsApp." });
  }

  const { config, problem: setupProblem } = paymentConfig();
  if (!config) return send(res, 503, { error: setupProblem });

  const { item, problem } = priceRequest(bodyObject(req));
  if (!item) return send(res, 400, { error: problem });

  const itemsInr = item.unitPriceInr * item.quantity;
  const amount = (itemsInr + SHIPPING_FEE_INR) * 100;
  if (!Number.isInteger(amount) || amount < MIN_AMOUNT_PAISE) {
    return send(res, 400, { error: "The amount must be at least ₹1." });
  }

  try {
    const order = await withTimeout(
      razorpayClient(config).orders.create({
        amount,
        currency: "INR",
        receipt: `hb_${Date.now().toString(36)}_${randomBytes(3).toString("hex")}`,
        notes: { ...item.notes, items_inr: String(itemsInr), shipping_inr: String(SHIPPING_FEE_INR) },
      }),
      RAZORPAY_TIMEOUT_MS,
    );
    return send(res, 200, {
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      key_id: config.keyId,
      label: item.label,
      shipping: SHIPPING_FEE_INR * 100,
    });
  } catch (error) {
    if ((error as { timeout?: boolean }).timeout) {
      console.error("Razorpay order timed out");
      return send(res, 504, { error: "The payment service is slow right now. Please try again in a minute." });
    }
    const status = razorpayStatus(error);
    if (status === 401) {
      console.error("Razorpay rejected the API keys", error);
      return send(res, 401, { error: "Online payment is not set up correctly. Please order on WhatsApp for now." });
    }
    console.error("Razorpay order failed", error);
    return send(res, 500, { error: "We could not start the payment. Please try again in a minute." });
  }
}
