import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve, sep } from "node:path";

export interface StoredText {
  path: string;
  text: string;
  sha: string;
}

export interface CommitWrite {
  path: string;
  text?: string;
  blobId?: string;
}

export interface StorageInfo {
  mode: "github" | "local";
  repo?: string;
  branch?: string;
}

export interface Storage {
  info(): StorageInfo;
  readText(path: string): Promise<StoredText>;
  /** The version id readText will report for this exact text once it is saved. */
  textSha(text: string): string;
  exists(path: string): Promise<boolean>;
  stageBlob(base64: string): Promise<string>;
  commit(args: { message: string; writes: CommitWrite[]; deletes: string[] }): Promise<{ commit: string }>;
}

export class StorageError extends Error {
  constructor(
    message: string,
    public status = 502,
  ) {
    super(message);
  }
}

/* ------------------------------------------------------------------ */
/* GitHub: every publish becomes one commit, which Vercel then deploys. */
/* ------------------------------------------------------------------ */

export function githubStorage(env = process.env, fetchImpl: typeof fetch = fetch): Storage {
  const token = env.GITHUB_TOKEN ?? "";
  const repo = env.GITHUB_REPO ?? "";
  const branch = env.GITHUB_BRANCH || env.VERCEL_GIT_COMMIT_REF || "main";

  if (!token || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    throw new StorageError(
      "Publishing is not set up yet. Add GITHUB_TOKEN and GITHUB_REPO (e.g. tumulth/Hunar-Birds-Website) in Vercel's environment variables.",
      503,
    );
  }

  const api = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const response = await fetchImpl(`https://api.github.com/repos/${repo}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "hunar-birds-admin",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
      },
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      const status = response.status;
      if (status === 401 || status === 403) {
        throw new StorageError("GitHub refused the access key. Check GITHUB_TOKEN has 'Contents: read and write' for this repository.", 502);
      }
      if (status === 404) throw new StorageError(`Not found on GitHub: ${path}`, 404);
      throw new StorageError(`GitHub error ${status}: ${detail.slice(0, 200)}`, status === 422 || status === 409 ? 409 : 502);
    }
    return (await response.json()) as T;
  };

  const encodePath = (path: string) => path.split("/").map(encodeURIComponent).join("/");

  const tryCommit = async (message: string, writes: CommitWrite[], deletes: string[]) => {
    const ref = await api<{ object: { sha: string } }>(`/git/ref/heads/${encodeURIComponent(branch)}`);
    const head = ref.object.sha;
    const headCommit = await api<{ tree: { sha: string } }>(`/git/commits/${head}`);
    const tree = await api<{ sha: string }>(`/git/trees`, {
      method: "POST",
      body: JSON.stringify({
        base_tree: headCommit.tree.sha,
        tree: [
          ...writes.map((write) =>
            write.blobId
              ? { path: write.path, mode: "100644", type: "blob", sha: write.blobId }
              : { path: write.path, mode: "100644", type: "blob", content: write.text ?? "" },
          ),
          ...deletes.map((path) => ({ path, mode: "100644", type: "blob", sha: null })),
        ],
      }),
    });
    const commit = await api<{ sha: string }>(`/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message, tree: tree.sha, parents: [head] }),
    });
    await api(`/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    return { commit: commit.sha };
  };

  return {
    info: () => ({ mode: "github", repo, branch }),

    // Git's own blob id, which is what the contents API reports as `sha`.
    textSha: (text) => {
      const data = Buffer.from(text, "utf8");
      return createHash("sha1").update(`blob ${data.length}\0`).update(data).digest("hex");
    },

    async readText(path) {
      const file = await api<{ content: string; sha: string; encoding: string }>(
        `/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`,
      );
      return { path, sha: file.sha, text: Buffer.from(file.content, "base64").toString("utf8") };
    },

    async exists(path) {
      try {
        await api(`/contents/${encodePath(path)}?ref=${encodeURIComponent(branch)}`);
        return true;
      } catch (error) {
        if (error instanceof StorageError && error.status === 404) return false;
        throw error;
      }
    },

    async stageBlob(base64) {
      const blob = await api<{ sha: string }>(`/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: base64, encoding: "base64" }),
      });
      return blob.sha;
    },

    async commit({ message, writes, deletes }) {
      try {
        return await tryCommit(message, writes, deletes);
      } catch (error) {
        // The branch moved while we were working (another publish landed). Try once more on top of it.
        if (error instanceof StorageError && error.status === 409) return tryCommit(message, writes, deletes);
        throw error;
      }
    },
  };
}

/* ------------------------------------------------------------------ */
/* Local: writes straight into this folder. Only for testing on your own computer. */
/* ------------------------------------------------------------------ */

export function localStorageDriver(root = process.cwd()): Storage {
  const base = resolve(root);
  const stage = join(tmpdir(), "hunar-birds-admin-blobs");
  const inside = (path: string) => {
    const full = resolve(base, path);
    if (!full.startsWith(base + sep)) throw new StorageError("Path escapes the project folder", 400);
    return full;
  };
  const shaOf = (data: Buffer | string) => createHash("sha1").update(data).digest("hex");

  return {
    info: () => ({ mode: "local" }),
    textSha: (text) => shaOf(text),
    async readText(path) {
      const full = inside(path);
      if (!existsSync(full)) throw new StorageError(`Not found: ${path}`, 404);
      const text = readFileSync(full, "utf8");
      return { path, text, sha: shaOf(text) };
    },
    async exists(path) {
      return existsSync(inside(path));
    },
    async stageBlob(base64) {
      const data = Buffer.from(base64, "base64");
      const id = shaOf(data);
      mkdirSync(stage, { recursive: true });
      writeFileSync(join(stage, id), data);
      return id;
    },
    async commit({ writes, deletes }) {
      for (const write of writes) {
        const full = inside(write.path);
        mkdirSync(dirname(full), { recursive: true });
        if (write.blobId) {
          const staged = join(stage, write.blobId.replace(/[^a-f0-9]/g, ""));
          if (!existsSync(staged)) throw new StorageError("An uploaded photo expired. Please add it again.", 400);
          copyFileSync(staged, full);
        } else {
          writeFileSync(full, write.text ?? "");
        }
      }
      for (const path of deletes) {
        const full = inside(path);
        if (existsSync(full)) rmSync(full);
      }
      return { commit: `local-${Date.now()}` };
    },
  };
}

export function getStorage(): Storage {
  if (process.env.ADMIN_STORAGE === "local") {
    if (process.env.VERCEL === "1") throw new StorageError("Local storage cannot be used on Vercel.", 500);
    return localStorageDriver();
  }
  return githubStorage();
}
