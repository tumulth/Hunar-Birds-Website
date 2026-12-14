import { createHmac, timingSafeEqual } from "node:crypto";
import { bodyObject, clientIp, methodNotAllowed, send, type ApiRequest, type ApiResponse } from "./_lib/http.js";
import { rateLimited } from "./_lib/rateLimit.js";
import { paymentConfig } from "./_lib/payments.js";

const field = (body: Record<string, unknown>, name: string) =>
  typeof body[name] === "string" ? (body[name] as string).trim().slice(0, 200) : "";

/**
 * POST /api/verify-payment
 * Body: { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 * Answers 200 only when the signature proves Razorpay sent this payment for this order.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");

  const limit = rateLimited(`verify:${clientIp(req)}`, 30, 10 * 60 * 1000);
  if (limit.limited) {
    res.setHeader("Retry-After", String(limit.retryAfterSeconds));
    return send(res, 429, { error: "Too many attempts. If you have paid, message us on WhatsApp with your payment ID." });
  }

  const { config, problem } = paymentConfig();
  if (!config) return send(res, 503, { error: problem });

  const body = bodyObject(req);
  const orderId = field(body, "razorpay_order_id");
  const paymentId = field(body, "razorpay_payment_id");
  const signature = field(body, "razorpay_signature");
  if (!orderId || !paymentId || !signature) {
    return send(res, 400, { error: "The payment details are incomplete." });
  }

  const expected = createHmac("sha256", config.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  const given = Buffer.from(signature, "utf8");
  const wanted = Buffer.from(expected, "utf8");
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
    return send(res, 400, { error: "We could not confirm this payment. If money left your account, message us on WhatsApp." });
  }

  return send(res, 200, { ok: true, order_id: orderId, payment_id: paymentId });
}
