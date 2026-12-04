// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import products from "@/content/products.json";
import site from "@/content/site.json";
import { createSessionToken, credentialsMatch, verifySessionToken } from "../../../api/_lib/auth";
import { PublishError, parsePublishRequest, publish } from "../../../api/_lib/publish";
import { StorageError, githubStorage, localStorageDriver, type CommitWrite, type Storage } from "../../../api/_lib/storage";

const SECRET = "x".repeat(40);
const BLOB = "a".repeat(40);

describe("login sessions", () => {
  it("accept their own token and refuse tampered or expired ones", () => {
    const now = Date.UTC(2026, 0, 1);
    const token = createSessionToken("maker", SECRET, now);
    expect(verifySessionToken(token, SECRET, now + 1000)).toEqual({ user: "maker" });
    expect(verifySessionToken(token, "y".repeat(40), now)).toBeNull();
    expect(verifySessionToken(`${token.slice(0, -2)}xx`, SECRET, now)).toBeNull();
    expect(verifySessionToken(`${token}é`, SECRET, now)).toBeNull();
    expect(verifySessionToken(token, SECRET, now + 9 * 3600 * 1000)).toBeNull();
    expect(verifySessionToken("", SECRET, now)).toBeNull();
  });

  it("match username without caring about capitals, password exactly", () => {
    const config = { username: "Maker", password: "a-long-password", secret: SECRET };
    expect(credentialsMatch(config, "maker ", "a-long-password")).toBe(true);
    expect(credentialsMatch(config, "maker", "A-long-password")).toBe(false);
    expect(credentialsMatch(config, "other", "a-long-password")).toBe(false);
  });
});

describe("what a publish request may touch", () => {
  const ok = { message: "Add piece", files: [{ path: "src/content/site.json", data: site }] };

  it("allows only the four content files", () => {
    expect(parsePublishRequest(ok).files).toHaveLength(1);
    for (const path of ["package.json", "vercel.json", "src/content/../../api/_lib/auth.ts", "api/admin/login.ts"]) {
      expect(() => parsePublishRequest({ ...ok, files: [{ path, data: {} }] })).toThrow(PublishError);
    }
  });

  it("allows photos only in the photo folders", () => {
    const image = (path: string, blobId = BLOB) => parsePublishRequest({ ...ok, images: [{ path, blobId }] });
    expect(image("public/images/art/peacock-painting.webp").images).toHaveLength(1);
    expect(() => image("public/index.html")).toThrow(PublishError);
    expect(() => image("public/images/art/a.webp", "not-a-blob")).toThrow(PublishError);
    expect(() => parsePublishRequest({ ...ok, deletes: ["public/products/ocean-bloom-crochet-top/1.png"] })).toThrow(PublishError);
  });

  it("needs a description", () => {
    expect(() => parsePublishRequest({ ...ok, message: " " })).toThrow("Describe the change.");
  });
});

/** An in-memory stand-in for GitHub. */
function memoryStorage(initial: Record<string, string>) {
  const files = new Map(Object.entries(initial));
  const commits: Array<{ message: string; writes: CommitWrite[]; deletes: string[] }> = [];
  const storage: Storage = {
    info: () => ({ mode: "local" }),
    textSha: (text) => `sha-${text.length}`,
    async readText(path) {
      const text = files.get(path);
      if (text === undefined) throw new StorageError(`Not found: ${path}`, 404);
      return { path, text, sha: `sha-${text.length}` };
    },
    async exists(path) {
      return files.has(path);
    },
    async stageBlob() {
      return BLOB;
    },
    async commit(args) {
      commits.push(args);
      for (const write of args.writes) files.set(write.path, write.text ?? "(photo)");
      for (const path of args.deletes) files.delete(path);
      return { commit: "c1" };
    },
  };
  return { storage, files, commits };
}

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

function setup() {
  return memoryStorage({
    "src/content/products.json": json(products),
    "src/content/artworks.json": "[]\n",
    "src/content/journal.json": "[]\n",
    "src/content/site.json": json(site),
    "public/images/products/home/old-blanket-crochet-front.webp": "(photo)",
  });
}

describe("publishing", () => {
  it("saves valid changes and new photos as one change", async () => {
    const { storage, commits } = setup();
    const piece = {
      ...products[0],
      id: "sage-wrap-top",
      name: "Sage Wrap Top",
      images: ["/images/products/wearables/sage-wrap-top-crochet-sage-front.webp"],
      imageAlts: ["Sage crochet wrap top laid flat on linen"],
      imageDescription: "Sage crochet wrap top laid flat on linen",
    };
    const result = await publish(
      storage,
      parsePublishRequest({
        message: 'Add piece "Sage Wrap Top"',
        files: [{ path: "src/content/products.json", data: [piece, ...products] }],
        images: [{ path: "public/images/products/wearables/sage-wrap-top-crochet-sage-front.webp", blobId: BLOB }],
      }),
      "maker",
    );
    expect(commits).toHaveLength(1);
    expect(commits[0].message).toBe('Admin: Add piece "Sage Wrap Top" (by maker)');
    expect(commits[0].writes.map((w) => w.path)).toEqual([
      "src/content/products.json",
      "public/images/products/wearables/sage-wrap-top-crochet-sage-front.webp",
    ]);
    expect(result.files["src/content/products.json"].sha).toMatch(/^sha-/);
  });

  it("refuses data that breaks the rules, and publishes nothing", async () => {
    const { storage, commits } = setup();
    const broken = [{ ...products[0], tags: ["bestseller", "on-sale"] }];
    await expect(
      publish(storage, parsePublishRequest({ message: "x", files: [{ path: "src/content/products.json", data: broken }] }), "maker"),
    ).rejects.toMatchObject({ status: 422 });
    expect(commits).toHaveLength(0);
  });

  it("refuses when the file changed since the admin opened it", async () => {
    const { storage } = setup();
    await expect(
      publish(
        storage,
        parsePublishRequest({
          message: "x",
          files: [{ path: "src/content/site.json", data: site }],
          expected: { "src/content/site.json": "sha-old" },
        }),
        "maker",
      ),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("refuses a photo that does not exist", async () => {
    const { storage } = setup();
    const piece = { ...products[0], images: ["/images/products/wearables/missing-crochet-front.webp"] };
    await expect(
      publish(storage, parsePublishRequest({ message: "x", files: [{ path: "src/content/products.json", data: [piece] }] }), "maker"),
    ).rejects.toThrow("does not exist");
  });

  it("never deletes a photo something still uses", async () => {
    const { storage, commits } = setup();
    const photo = "/images/products/home/old-blanket-crochet-front.webp";
    const keeps = [{ ...products[0], images: [photo] }];
    await publish(
      storage,
      parsePublishRequest({
        message: "x",
        files: [{ path: "src/content/products.json", data: keeps }],
        deletes: [`public${photo}`],
      }),
      "maker",
    );
    expect(commits[0].deletes).toEqual([]);

    await publish(
      storage,
      parsePublishRequest({ message: "y", files: [{ path: "src/content/products.json", data: products }], deletes: [`public${photo}`] }),
      "maker",
    );
    expect(commits[1].deletes).toEqual([`public${photo}`]);
  });
});

describe("GitHub storage", () => {
  it("reports the same version id GitHub does", () => {
    const github = githubStorage({ GITHUB_TOKEN: "t", GITHUB_REPO: "o/r" }, vi.fn());
    // `git hash-object` of "hello\n"
    expect(github.textSha("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
    expect(localStorageDriver().textSha("hello\n")).not.toBe("");
  });

  it("publishes by building a tree, a commit and moving the branch", async () => {
    const calls: Array<{ url: string; method: string; body?: unknown }> = [];
    const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : undefined });
      if (url.includes("/git/ref/heads/")) return reply({ object: { sha: "head1" } });
      if (url.endsWith("/git/commits/head1")) return reply({ tree: { sha: "tree0" } });
      if (url.endsWith("/git/trees")) return reply({ sha: "tree1" });
      if (url.endsWith("/git/commits")) return reply({ sha: "commit1" });
      return reply({});
    });
    const github = githubStorage({ GITHUB_TOKEN: "t", GITHUB_REPO: "owner/repo", GITHUB_BRANCH: "honorbirds-changes" }, fetchMock as typeof fetch);
    const result = await github.commit({
      message: "Admin: test",
      writes: [
        { path: "src/content/site.json", text: "{}\n" },
        { path: "public/images/art/a-painting.webp", blobId: BLOB },
      ],
      deletes: ["public/images/art/old-painting.webp"],
    });
    expect(result.commit).toBe("commit1");
    expect(calls.map((c) => `${c.method} ${c.url.replace("https://api.github.com/repos/owner/repo", "")}`)).toEqual([
      "GET /git/ref/heads/honorbirds-changes",
      "GET /git/commits/head1",
      "POST /git/trees",
      "POST /git/commits",
      "PATCH /git/refs/heads/honorbirds-changes",
    ]);
    const tree = calls[2].body as { base_tree: string; tree: Array<Record<string, unknown>> };
    expect(tree.base_tree).toBe("tree0");
    expect(tree.tree).toContainEqual({ path: "public/images/art/old-painting.webp", mode: "100644", type: "blob", sha: null });
    expect(calls[4].body).toEqual({ sha: "commit1", force: false });
  });

  it("explains a bad access key in plain words", async () => {
    const fetchMock = vi.fn(async () => new Response("{}", { status: 401 }));
    const github = githubStorage({ GITHUB_TOKEN: "t", GITHUB_REPO: "owner/repo" }, fetchMock as unknown as typeof fetch);
    await expect(github.readText("src/content/site.json")).rejects.toThrow("GITHUB_TOKEN");
  });

  it("refuses to start without a token", () => {
    expect(() => githubStorage({}, vi.fn())).toThrow("Publishing is not set up yet");
  });
});
