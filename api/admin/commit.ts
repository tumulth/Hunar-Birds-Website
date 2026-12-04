import { requireAdmin } from "../_lib/auth.js";
import { bodyObject, methodNotAllowed, send, type ApiRequest, type ApiResponse } from "../_lib/http.js";
import { errorResponse, parsePublishRequest, publish } from "../_lib/publish.js";
import { getStorage } from "../_lib/storage.js";

/** Publishes a set of checked changes as one update to the website. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");
  const session = requireAdmin(req, res);
  if (!session) return;

  try {
    const request = parsePublishRequest(bodyObject(req));
    const result = await publish(getStorage(), request, session.user);
    return send(res, 200, { ok: true, ...result });
  } catch (error) {
    const { status, body } = errorResponse(error);
    return send(res, status, body);
  }
}
