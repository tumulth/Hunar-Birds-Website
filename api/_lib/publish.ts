import { CONTENT_FILES, UPLOAD_PATH_PATTERN, type ContentPath } from "../../src/content/schema.js";
import { StorageError, type CommitWrite, type Storage } from "./storage.js";

export interface PublishRequest {
  message: string;
  files: Array<{ path: string; data: unknown }>;
  images: Array<{ path: string; blobId: string }>;
  deletes: string[];
  expected: Record<string, string>;
}

export class PublishError extends Error {
  constructor(
    message: string,
    public status = 400,
    public details?: unknown,
  ) {
    super(message);
  }
}

const isContentPath = (path: string): path is ContentPath => Object.prototype.hasOwnProperty.call(CONTENT_FILES, path);

/** Every uploaded-image path (/images/...) mentioned anywhere in a content file. */
export function managedImageRefs(data: unknown): Set<string> {
  const refs = new Set<string>();
  const visit = (value: unknown) => {
    if (typeof value === "string") {
      if (/^\/images\/[a-z0-9/-]+\.(?:webp|jpg)$/.test(value)) refs.add(value);
    } else if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === "object") {
      Object.values(value).forEach(visit);
    }
  };
  visit(data);
  return refs;
}

export function parsePublishRequest(body: Record<string, unknown>): PublishRequest {
  const message = typeof body.message === "string" ? body.message.replace(/[\r\n]+/g, " ").trim().slice(0, 100) : "";
  const files = Array.isArray(body.files) ? body.files : [];
  const images = Array.isArray(body.images) ? body.images : [];
  const deletes = Array.isArray(body.deletes) ? body.deletes : [];
  const expected = body.expected && typeof body.expected === "object" ? (body.expected as Record<string, string>) : {};

  if (!message) throw new PublishError("Describe the change.");
  if (files.length === 0 && images.length === 0 && deletes.length === 0) throw new PublishError("Nothing to publish.");
  if (files.length > 4 || images.length > 12 || deletes.length > 40) throw new PublishError("Too many changes in one go.");

  return {
    message,
    files: files.map((file) => {
      const f = file as { path?: unknown; data?: unknown };
      if (typeof f.path !== "string" || !isContentPath(f.path)) throw new PublishError(`The admin cannot edit ${String(f.path)}.`);
      return { path: f.path, data: f.data };
    }),
    images: images.map((image) => {
      const i = image as { path?: unknown; blobId?: unknown };
      if (typeof i.path !== "string" || !UPLOAD_PATH_PATTERN.test(i.path)) {
        throw new PublishError(`Photos can only be saved as .webp or .jpg inside public/images/. Got ${String(i.path)}.`);
      }
      if (typeof i.blobId !== "string" || !/^[a-f0-9]{40}$/.test(i.blobId)) throw new PublishError("A photo upload is missing.");
      return { path: i.path, blobId: i.blobId };
    }),
    deletes: deletes.map((path) => {
      if (typeof path !== "string" || !UPLOAD_PATH_PATTERN.test(path)) {
        throw new PublishError(`Only photos uploaded through the admin can be deleted. Got ${String(path)}.`);
      }
      return path;
    }),
    expected,
  };
}

/**
 * Validates every file against the rulebook, checks nobody else changed it in the
 * meantime, checks every photo it mentions really exists, then publishes it all as one change.
 */
export async function publish(storage: Storage, request: PublishRequest, author: string) {
  const writes: CommitWrite[] = [];
  const saved: Record<string, { sha: string; data: unknown }> = {};
  const uploaded = new Set(request.images.map((image) => image.path.replace(/^public/, "")));
  const stillReferenced = new Set<string>();

  for (const file of request.files) {
    const schema = CONTENT_FILES[file.path as ContentPath];
    const parsed = schema.safeParse(file.data);
    if (!parsed.success) {
      throw new PublishError("Some details are missing or not allowed.", 422, parsed.error.issues.slice(0, 20));
    }

    const current = await storage.readText(file.path);
    const expectedSha = request.expected[file.path];
    if (expectedSha && expectedSha !== current.sha) {
      throw new PublishError("This was changed somewhere else since you opened it. Reload the admin and try again.", 409);
    }

    const before = managedImageRefs(JSON.parse(current.text));
    const after = managedImageRefs(parsed.data);
    for (const ref of after) {
      stillReferenced.add(ref);
      if (!before.has(ref) && !uploaded.has(ref) && !(await storage.exists(`public${ref}`))) {
        throw new PublishError(`The photo ${ref} does not exist. Add it again.`, 422);
      }
    }

    const text = `${JSON.stringify(parsed.data, null, 2)}\n`;
    writes.push({ path: file.path, text });
    saved[file.path] = { sha: storage.textSha(text), data: parsed.data };
  }

  for (const image of request.images) writes.push({ path: image.path, blobId: image.blobId });

  if (request.deletes.length > 0) {
    // Photos can be shared between files (a journal post may reuse a product photo), so check the others too.
    const written = new Set(request.files.map((file) => file.path));
    for (const path of Object.keys(CONTENT_FILES)) {
      if (written.has(path)) continue;
      const other = await storage.readText(path);
      managedImageRefs(JSON.parse(other.text)).forEach((ref) => stillReferenced.add(ref));
    }
  }

  const deletes: string[] = [];
  for (const path of request.deletes) {
    if (stillReferenced.has(path.replace(/^public/, ""))) continue; // never delete a photo that is still in use
    if (await storage.exists(path)) deletes.push(path);
  }

  if (writes.length === 0 && deletes.length === 0) throw new PublishError("Nothing to publish.");

  const result = await storage.commit({ message: `Admin: ${request.message} (by ${author})`, writes, deletes });
  return { commit: result.commit, files: saved, deleted: deletes };
}

export function errorResponse(error: unknown): { status: number; body: Record<string, unknown> } {
  if (error instanceof PublishError) return { status: error.status, body: { error: error.message, details: error.details } };
  if (error instanceof StorageError) return { status: error.status, body: { error: error.message } };
  console.error(error);
  return { status: 500, body: { error: "Something went wrong on the server. Nothing was published." } };
}
