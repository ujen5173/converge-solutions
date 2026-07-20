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

const authHeaders = (): Record<string, string> =>
  API_TOKEN ? { Authorization: `Bearer ${API_TOKEN}` } : {};

/**
 * Fetch from the Strapi REST API. Returns the `data` payload, or null when the
 * CMS is unreachable / errors — callers fall back to bundled content so the
 * site renders even without Strapi running.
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
    });
    if (!res.ok) return null;
    const json = await res.json();
    return (json.data as T) ?? null;
  } catch {
    return null;
  }
}

/**
 * Push files through Strapi's upload plugin and return their media IDs, ready
 * to be attached to an entry created by `postApi`. Strapi has no way to accept
 * a file inline on a JSON create, so an upload is always two round trips.
 *
 * Returns null on any failure, matching `fetchApi`'s convention — callers fall
 * back to telling the visitor to email us instead of losing the submission
 * silently.
 */
export async function uploadFiles(files: File[]): Promise<number[] | null> {
  if (files.length === 0) return [];
  try {
    const form = new FormData();
    for (const file of files) form.append("files", file, file.name);
    const res = await fetch(strapiUrl("/api/upload"), {
      method: "POST",
      headers: authHeaders(),
      body: form,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (!Array.isArray(json)) return null;
    return json.map((f: { id: number }) => f.id);
  } catch {
    return null;
  }
}

export async function postApi(
  path: string,
  data: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(strapiUrl(`/api/${path}`), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ data }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
