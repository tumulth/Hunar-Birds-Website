import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { header, send, type ApiRequest, type ApiResponse } from "./http.js";

export const COOKIE_NAME = "hb_admin";
const SESSION_HOURS = 8;
export const MIN_PASSWORD_LENGTH = 10;

export interface AdminConfig {
  username: string;
  password: string;
  secret: string;
}

/** Reads the login settings from environment variables (set in Vercel › Settings › Environment Variables). */
export function adminConfig(): { config?: AdminConfig; problem?: string } {
  const username = process.env.ADMIN_USERNAME?.trim() ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.ADMIN_SESSION_SECRET ?? "";

  if (!username || !password || !secret) {
    return {
      problem:
        "The admin is not set up yet. Add ADMIN_USERNAME, ADMIN_PASSWORD and ADMIN_SESSION_SECRET in Vercel's environment variables, then redeploy.",
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { problem: `ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters long.` };
  }
  if (secret.length < 32) {
    return { problem: "ADMIN_SESSION_SECRET must be at least 32 random characters." };
  }
  return { config: { username, password, secret } };
}

function digest(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Compares in constant time so the answer cannot be guessed from response timing. */
export function safeEqual(a: string, b: string) {
  return timingSafeEqual(digest(a), digest(b));
}

export function credentialsMatch(config: AdminConfig, username: string, password: string) {
  const userOk = safeEqual(username.trim().toLowerCase(), config.username.toLowerCase());
  const passOk = safeEqual(password, config.password);
  return userOk && passOk;
}

const b64url = (input: Buffer | string) => Buffer.from(input).toString("base64url");

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createSessionToken(username: string, secret: string, now = Date.now()) {
  const payload = b64url(JSON.stringify({ u: username, exp: now + SESSION_HOURS * 3600 * 1000 }));
  return `${payload}.${sign(payload, secret)}`;
}

export function verifySessionToken(token: string, secret: string, now = Date.now()): { user: string } | null {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  // Hash both sides first: equal-length digests, so odd input (non-ASCII, wrong length) is refused, never thrown.
  if (!safeEqual(sign(payload, secret), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { u?: string; exp?: number };
    if (!data.u || typeof data.exp !== "number" || data.exp < now) return null;
    return { user: data.u };
  } catch {
    return null;
  }
}

function readCookie(req: ApiRequest, name: string) {
  const raw = header(req, "cookie");
  for (const part of raw.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }
  return "";
}

const isSecureContext = () => process.env.VERCEL === "1" || process.env.NODE_ENV === "production";

export function sessionCookie(token: string) {
  return [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    "Path=/api/admin",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${SESSION_HOURS * 3600}`,
    isSecureContext() ? "Secure" : "",
  ]
    .filter(Boolean)
    .join("; ");
}

export function clearedCookie() {
  return [`${COOKIE_NAME}=`, "Path=/api/admin", "HttpOnly", "SameSite=Strict", "Max-Age=0", isSecureContext() ? "Secure" : ""]
    .filter(Boolean)
    .join("; ");
}

/**
 * Lets a request through only with a valid session cookie. Requests that change
 * anything must also carry the X-HB-Admin header, which other websites cannot send.
 */
export function requireAdmin(req: ApiRequest, res: ApiResponse): { user: string } | null {
  const { config, problem } = adminConfig();
  if (!config) {
    send(res, 503, { error: problem });
    return null;
  }
  const session = verifySessionToken(readCookie(req, COOKIE_NAME), config.secret);
  if (!session) {
    send(res, 401, { error: "Please log in again." });
    return null;
  }
  if (req.method !== "GET" && header(req, "x-hb-admin") !== "1") {
    send(res, 403, { error: "This request was blocked for safety." });
    return null;
  }
  return session;
}

/* Best-effort brute-force brake. Serverless instances are short-lived, so a long password still matters most. */
const failures = new Map<string, { count: number; since: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

export function isLockedOut(ip: string, now = Date.now()) {
  const entry = failures.get(ip);
  if (!entry) return false;
  if (now - entry.since > WINDOW_MS) {
    failures.delete(ip);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(ip: string, now = Date.now()) {
  const entry = failures.get(ip);
  if (!entry || now - entry.since > WINDOW_MS) failures.set(ip, { count: 1, since: now });
  else entry.count += 1;
}

export function clearFailures(ip: string) {
  failures.delete(ip);
}
