import { headers } from "next/headers";

/**
 * Per-IP throttle for the public form endpoints.
 *
 * Server actions are ordinary HTTP endpoints — anyone can find the action ID in
 * the page payload and POST to it in a loop. Without a limit that's unbounded
 * rows in the database and, on the careers form, unbounded files on disk.
 *
 * Deliberately in-memory: state lives per server process, so this is a real
 * limit on a single Node instance and a per-instance one behind a load
 * balancer. It buys nothing against a distributed flood — that belongs at the
 * CDN/WAF layer. What it does stop is the realistic case, one script hammering
 * a form.
 */
type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

/** Drop expired buckets so a long-lived process doesn't accumulate every IP. */
function sweep(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

/**
 * Headers set by a platform's own edge, which it overwrites on every request
 * and a client therefore cannot forge. Checked before `x-forwarded-for`.
 */
const PLATFORM_IP_HEADERS = [
  "x-vercel-forwarded-for",
  "cf-connecting-ip",
  "true-client-ip",
  "fly-client-ip",
];

/**
 * How many proxies sit in front of this app.
 *
 * `x-forwarded-for` is append-only and unauthenticated: a client can send
 * `X-Forwarded-For: 1.2.3.4` and every proxy in the chain simply appends to it.
 * Reading the *left-most* entry therefore reads whatever the client typed —
 * rotate it per request and every rate-limit bucket is fresh, which makes the
 * limit decorative.
 *
 * The right-most entry is the peer our own edge saw. Counting `TRUSTED_PROXIES`
 * hops in from the right lands on the real client and skips the forged prefix.
 * Default 0 — with no proxy configured the header is ignored entirely rather
 * than trusted, so a direct-to-Node deployment fails closed.
 */
const TRUSTED_PROXIES = Number(process.env.TRUSTED_PROXY_HOPS ?? "0");

export async function clientIp(): Promise<string> {
  const h = await headers();

  for (const name of PLATFORM_IP_HEADERS) {
    const value = h.get(name)?.trim();
    if (value) return value;
  }

  if (TRUSTED_PROXIES > 0) {
    const chain = h.get("x-forwarded-for")?.split(",") ?? [];
    const index = chain.length - TRUSTED_PROXIES;
    const candidate = chain[index]?.trim();
    if (candidate) return candidate;
  }

  // Falls back to a single shared bucket, which throttles everyone together
  // rather than not at all. Noticeable only if the app is genuinely reachable
  // without a proxy, which is the case where the header cannot be trusted.
  return h.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Returns true when the caller is within its allowance and records the hit.
 *
 * @param key    Bucket name, scoped per form so the contact form and the
 *               careers form don't share an allowance.
 * @param limit  Requests permitted per window.
 * @param windowMs Window length in milliseconds.
 */
export async function allowRequest(
  key: string,
  limit: number,
  windowMs: number,
): Promise<boolean> {
  const now = Date.now();
  if (buckets.size > 5000) sweep(now);

  const ip = await clientIp();
  const bucketKey = `${key}:${ip}`;
  const bucket = buckets.get(bucketKey);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;

  bucket.count += 1;
  return true;
}
