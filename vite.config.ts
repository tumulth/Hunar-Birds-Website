import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import type { IncomingMessage, ServerResponse } from "http";
import { componentTagger } from "lovable-tagger";

/**
 * In development, serves the admin page at /admin and runs the same /api/admin/*
 * functions that Vercel runs in production, so the admin can be tested locally.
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

        const match = url.pathname.match(/^\/api\/admin\/([a-z]+)$/);
        if (!match) return next();

        const send = (status: number, body: unknown) => {
          res.statusCode = status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(body));
        };

        try {
          const raw = req.method === "GET" ? "" : await readBody(req);
          const mod = await server.ssrLoadModule(`/api/admin/${match[1]}.ts`);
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
          if ((error as { code?: string }).code === "ERR_LOAD_URL") return send(404, { error: "No such admin action" });
          console.error(error);
          send(500, { error: String((error as Error).message ?? error) });
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Make ADMIN_* and GITHUB_* from .env.local available to the local admin API.
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (/^(ADMIN_|GITHUB_)/.test(key) && process.env[key] === undefined) process.env[key] = value;
  }

  return {
    server: {
      host: "::",
      port: 8080,
      hmr: {
        overlay: false,
      },
    },
    plugins: [react(), adminDevServer(), mode === "development" && componentTagger()].filter(Boolean),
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
