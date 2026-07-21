const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

/**
 * Server-only. Writes (uploads, application/contact entries) authenticate with
 * this so those endpoints never have to be opened to the public role. The
 * missing `NEXT_PUBLIC_` prefix is deliberate — it keeps the token out of the
 * client bundle.
 */
const API_TOKEN = process.env.STRAPI_API_TOKEN;

const strapiUrl = (path: string) => `${STRAPI_URL}${path}`;

/**
 * Read timeout. Without one, a CMS that accepts the connection but never
 * answers holds the render open until the hosting platform's own timeout fires
 * — the fallback to bundled seed content exists precisely so a sick CMS costs
 * the visitor nothing, and it only works if we stop waiting.
 */
const READ_TIMEOUT_MS = 5000;

/** Uploads carry up to 10MB over a slow connection, so they get longer. */
const WRITE_TIMEOUT_MS = 30000;

const authHeaders = (): Record<string, string> =>
  API_TOKEN ? { Authorization: `Bearer ${API_TOKEN}` } : {};

/**
 * Fetch from the Strapi REST API. Returns the `data` payload, or null when the
 * CMS is unreachable / errors — callers fall back to bundled content so the
 * site renders even without Strapi running.
 *
 * Reads are unauthenticated on purpose. They only ever touch content the public
 * role can already see, and sending the write token on every page render would
 * put it one misconfigured route away from fetching something it shouldn't.
 */
export async function fetchApi<T>(
  path: string,
  query?: Record<string, string>,
): Promise<T | null> {
  const params = new URLSearchParams(query);
  const qs = params.size > 0 ? `?${params.toString()}` : "";
  try {
    const res = await fetch(strapiUrl(`/api/${path}${qs}`), {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(READ_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json.data as T) ?? null;
  } catch {
    return null;
  }
}

/**
 * Push one file through Strapi's upload plugin and return its media ID, ready
 * to be attached to an entry created by `postApi`. Strapi has no way to accept
 * a file inline on a JSON create, so an upload is always two round trips.
 *
 * One file per call rather than a batch: the batch endpoint gives no ordering
 * guarantee, and the previous code read the results back positionally — a
 * reordered response would have filed someone's cover letter as their CV.
 *
 * Returns null on any failure, matching `fetchApi`'s convention.
 */
export async function uploadFile(file: File): Promise<number | null> {
  try {
    const form = new FormData();
    form.append("files", file, file.name);
    const res = await fetch(strapiUrl("/api/upload"), {
      method: "POST",
      headers: authHeaders(),
      body: form,
      signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const json = await res.json();
    const id = Array.isArray(json) ? json[0]?.id : undefined;
    return typeof id === "number" ? id : null;
  } catch {
    return null;
  }
}

/**
 * Note there is deliberately no `deleteFile` here.
 *
 * A CV that uploads fine but never gets attached to an application would be an
 * orphan — a candidate's document at a live URL with no record of it. Cleaning
 * that up from here would mean granting the frontend's token `upload.destroy`,
 * which is delete-any-media: one leaked token and the whole library goes,
 * images and all. That's a destructive capability to hand over for tidiness.
 *
 * Instead the CMS discards its own rejects (see the job-application
 * controller), which covers every case except the network dying mid-request.
 */
export async function postApi(
  path: string,
  data: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(strapiUrl(`/api/${path}`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout(WRITE_TIMEOUT_MS),
    });
    return res.ok;
  } catch {
    return false;
  }
}
