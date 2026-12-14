/**
 * A small per-visitor request limit for the public payment endpoints.
 *
 * Counts live in the memory of each server instance, so this stops a single visitor or
 * script from hammering one instance; it is not a global quota across all of Vercel.
 * For that, turn on Vercel's Firewall rate limiting (see the setup notes).
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

export function rateLimited(key: string, limit: number, windowMs: number, now = Date.now()) {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return { limited: false, retryAfterSeconds: 0 };
  }
  bucket.count += 1;
  return {
    limited: bucket.count > limit,
    retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
  };
}

/** Rejects if `promise` takes longer than `ms`, so a slow upstream cannot hang the function. */
export function withTimeout<T>(promise: Promise<T>, ms: number, message = "Timed out"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(Object.assign(new Error(message), { timeout: true })), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
