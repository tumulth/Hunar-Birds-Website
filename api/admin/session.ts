import { requireAdmin } from "../_lib/auth.js";
import { methodNotAllowed, send, type ApiRequest, type ApiResponse } from "../_lib/http.js";
import { errorResponse } from "../_lib/publish.js";
import { getStorage } from "../_lib/storage.js";

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") return methodNotAllowed(res, "GET");
  const session = requireAdmin(req, res);
  if (!session) return;
  try {
    return send(res, 200, { ok: true, user: session.user, storage: getStorage().info() });
  } catch (error) {
    const { status, body } = errorResponse(error);
    return send(res, status, body);
  }
}
