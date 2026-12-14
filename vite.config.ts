import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import type { IncomingMessage, ServerResponse } from "http";
import { componentTagger } from "lovable-tagger";
import { mkdirSync, writeFileSync } from "fs";
import { buildAllPages, outputFile, renderPage, sitemap } from "./src/seo/render";

/**
 * After the build, writes one HTML file per page (with its own title, description, link preview,
 * structured data and crawler-readable text), plus sitemap.xml and a 404.html, all from src/seo/meta.ts.
 */
function seoPages(): Plugin {
  let outDir = "dist";
  return {
    name: "hunar-birds-seo-pages",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    writeBundle(_options, bundle) {
      // Take the freshly built page from the bundle, not from disk, so an old processed file is never reused.
      const built = bundle["index.html"];
      if (!built || built.type !== "asset") throw new Error("seo: the build produced no index.html");
      const template = String(built.source);
      const { pages, notFound } = buildAllPages();
      for (const page of pages) {
        const file = path.join(outDir, outputFile(page.path));
        mkdirSync(path.dirname(file), { recursive: true });
        writeFileSync(file, renderPage(template, page));
      }
      writeFileSync(path.join(outDir, "404.html"), renderPage(template, notFound));
      writeFileSync(path.join(outDir, "sitemap.xml"), sitemap(pages));
      console.log(`seo: wrote ${pages.length} pages, 404.html and sitemap.xml`);
    },
  };
}

/**
 * In development, serves the admin page at /admin and runs the same /api/admin/*
 * and payment functions that Vercel runs in production, so both can be tested locally.
 */
function adminDevServer(): Plugin {
  const readBody = (req: IncomingMessage) =>
    new Promise<string>((resolve, reject) => {
      let size = 0;
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > 6 * 1024 * 1024) {
          reject(new Error("Body too large"));
          req.destroy();
          return;
        }
        chunks.push(chunk);
      });
      req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
      req.on("error", reject);
    });

  return {
    name: "hunar-birds-admin-dev",
    apply: "serve",
    configureServer(server: ViteDevServer) {
      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
        const url = new URL(req.url ?? "/", "http://localhost");

        if (url.pathname === "/admin" || (url.pathname.startsWith("/admin/") && !path.extname(url.pathname))) {
          req.url = "/admin/index.html";
          return next();
        }

        const match = url.pathname.match(/^\/api\/(admin\/[a-z]+|create-order|verify-payment)$/);
        if (!match) return next();

        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };

        try {
          const raw = req.method === "GET" ? "" : await readBody(req);
          const mod = await server.ssrLoadModule(`/api/${match[1]}.ts`);
          const apiReq = Object.assign(req, { body: raw ? JSON.parse(raw) : undefined });
          const apiRes = {
            status(code: number) {
              res.statusCode = code;
              return apiRes;
            },
            setHeader: (name: string, value: string | string[]) => res.setHeader(name, value),
            json: (body: unknown) => {
              res.setHeader("Content-Type", "application/json");
              res.end(JSON.stringify(body));
            },
            end: (body?: string) => res.end(body),
          };
          await mod.default(apiReq, apiRes);
        } catch (error) {
          if ((error as { code?: string }).code === "ERR_LOAD_URL") return send(404, { error: "No such action" });
          console.error(error);
          send(500, { error: String((error as Error).message ?? error) });
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Make ADMIN_*, GITHUB_* and RAZORPAY_* from .env / .env.local available to the local API.
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (/^(ADMIN_|GITHUB_|RAZORPAY_)/.test(key) && process.env[key] === undefined) process.env[key] = value;
  }

  return {
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
    },
    plugins: [react(), adminDevServer(), seoPages(), mode === "development" && componentTagger()].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, "index.html"),
          admin: path.resolve(__dirname, "admin/index.html"),
        },
      },
    },
  };
});
