import { requireAdmin } from "../_lib/auth.js";
import { bodyObject, methodNotAllowed, send, type ApiRequest, type ApiResponse } from "../_lib/http.js";
import { errorResponse } from "../_lib/publish.js";
import { getStorage } from "../_lib/storage.js";

const MAX_BYTES = 1.5 * 1024 * 1024;

/** Accepts one photo the admin page has already resized and converted (WebP, or JPEG where the browser cannot make WebP) and parks it until publish. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "POST") return methodNotAllowed(res, "POST");
  const session = requireAdmin(req, res);
  if (!session) return;

  const body = bodyObject(req);
  const base64 = typeof body.base64 === "string" ? body.base64 : "";
  if (!/^[A-Za-z0-9+/]+=*$/.test(base64)) return send(res, 400, { error: "The photo did not arrive in one piece. Try again." });

  const bytes = Buffer.from(base64, "base64");
  if (bytes.length > MAX_BYTES) return send(res, 413, { error: "That photo is too heavy (over 1.5 MB) even after conversion." });
  const isWebp = bytes.length > 12 && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  const isJpeg = bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!isWebp && !isJpeg) return send(res, 415, { error: "Only photos prepared by the admin page can be uploaded." });

  try {
    const id = await getStorage().stageBlob(base64);
    return send(res, 200, { id });
  } catch (error) {
    const { status, body: errorBody } = errorResponse(error);
    return send(res, status, errorBody);
  }
}
