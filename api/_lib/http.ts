/** Minimal request/response shapes shared by Vercel functions and the local dev server. */
export interface ApiRequest {
  method?: string;
  url?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

export interface ApiResponse {
  status(code: number): ApiResponse;
  setHeader(name: string, value: string | string[]): unknown;
  json(body: unknown): unknown;
  end(body?: string): unknown;
}

export function header(req: ApiRequest, name: string): string {
  const value = req.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

export function send(res: ApiResponse, status: number, body: unknown) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(status).json(body);
}

export function methodNotAllowed(res: ApiResponse, allowed: string) {
  res.setHeader("Allow", allowed);
  send(res, 405, { error: `Use ${allowed} for this address.` });
}

export function clientIp(req: ApiRequest) {
  return (header(req, "x-forwarded-for").split(",")[0] || req.socket?.remoteAddress || "unknown").trim();
}

export function bodyObject(req: ApiRequest): Record<string, unknown> {
  if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === "string") {
    try {
      const parsed = JSON.parse(req.body);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
