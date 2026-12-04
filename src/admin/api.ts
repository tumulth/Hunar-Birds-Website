/** Talks to the /api/admin functions. Every call carries the admin header the server checks. */

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
  }
}

export async function api<T>(name: string, init: { method?: "GET" | "POST"; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/admin/${name}`, {
      method: init.method ?? "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "X-HB-Admin": "1",
        ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
  } catch {
    throw new ApiError("Could not reach the website. Check your internet connection and try again.", 0);
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    // Some errors (like a timeout page) are not JSON.
  }
  if (!response.ok) {
    const body = (data ?? {}) as { error?: string; details?: unknown };
    const fallback =
      response.status === 413
        ? "That upload is too large."
        : response.status === 504
          ? "The website took too long to answer. Nothing was published; try again."
          : `Something went wrong (error ${response.status}).`;
    throw new ApiError(body.error ?? fallback, response.status, body.details);
  }
  return data as T;
}

export interface StorageInfo {
  mode: "github" | "local";
  repo?: string;
  branch?: string;
}

export interface SessionResponse {
  ok: true;
  user: string;
  storage: StorageInfo;
}
