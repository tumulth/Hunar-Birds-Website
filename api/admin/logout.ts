import { clearedCookie } from "../_lib/auth.js";
import { methodNotAllowed, send, type ApiRequest, type ApiResponse } from "../_lib/http.js";

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");
  res.setHeader("Set-Cookie", clearedCookie());
  return send(res, 200, { ok: true });
}
