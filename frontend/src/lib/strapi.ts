const STRAPI_URL =
  process.env.NEXT_PUBLIC_STRAPI_URL ?? "http://localhost:1337";

export function strapiUrl(path: string): string {
  return `${STRAPI_URL}${path}`;
}

/**
 * Fetch from the Strapi REST API. Returns the `data` payload, or null when the
 * CMS is unreachable / errors callers fall back to bundled content so the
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

export async function postApi(
  path: string,
  data: Record<string, unknown>,
): Promise<boolean> {
  try {
    const res = await fetch(strapiUrl(`/api/${path}`), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
