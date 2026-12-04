import { CONTENT_PATHS } from "../../src/content/schema.js";
import { requireAdmin } from "../_lib/auth.js";
import { methodNotAllowed, send, type ApiRequest, type ApiResponse } from "../_lib/http.js";
import { errorResponse } from "../_lib/publish.js";
import { getStorage } from "../_lib/storage.js";

/** Returns the latest saved version of every editable file, straight from where it is stored. */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== "GET") return methodNotAllowed(res, "GET");
  const session = requireAdmin(req, res);
  if (!session) return;

  try {
    const storage = getStorage();
    const entries = await Promise.all(
      CONTENT_PATHS.map(async (path) => {
        const file = await storage.readText(path);
        return [path, { sha: file.sha, data: JSON.parse(file.text) }] as const;
      }),
    );
    return send(res, 200, { files: Object.fromEntries(entries), storage: storage.info() });
  } catch (error) {
    const { status, body } = errorResponse(error);
    return send(res, status, body);
  }
}
