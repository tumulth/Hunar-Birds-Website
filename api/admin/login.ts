import {
  adminConfig,
  clearFailures,
  createSessionToken,
  credentialsMatch,
  isLockedOut,
  recordFailure,
  sessionCookie,
} from "../_lib/auth.js";
import { bodyObject, clientIp, methodNotAllowed, send, sleep, type ApiRequest, type ApiResponse } from "../_lib/http.js";

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");

  const { config, problem } = adminConfig();
  if (!config) return send(res, 503, { error: problem });

  const ip = clientIp(req);
  if (isLockedOut(ip)) {
    return send(res, 429, { error: "Too many wrong attempts. Wait 15 minutes and try again." });
  }

  const body = bodyObject(req);
  const username = typeof body.username === "string" ? body.username.slice(0, 100) : "";
  const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";

  if (!credentialsMatch(config, username, password)) {
    recordFailure(ip);
    await sleep(700);
    return send(res, 401, { error: "That username and password do not match." });
  }

  clearFailures(ip);
  res.setHeader("Set-Cookie", sessionCookie(createSessionToken(config.username, config.secret)));
  return send(res, 200, { ok: true, user: config.username });
}
