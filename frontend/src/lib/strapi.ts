/**
 * Strapi is now WRITE-ONLY. All page content is read from Sanity (see
 * `content.ts` / `sanity.ts`); Strapi remains solely the backend for the public
 * forms — contact and job-application entries plus CV uploads. Until those intake
 * flows move too, Strapi must keep running even though no page reads from it.
 */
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

/** Uploads carry up to 10MB over a slow connection, so they get longer. */
const WRITE_TIMEOUT_MS = 30000;

const authHeaders = (): Record<string, string> =>
  API_TOKEN ? { Authorization: `Bearer ${API_TOKEN}` } : {};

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
    if (!res.ok) {
      await logWriteFailure("upload", res);
      return null;
    }
    const json = await res.json();
    const id = Array.isArray(json) ? json[0]?.id : undefined;
    return typeof id === "number" ? id : null;
  } catch (error) {
    console.error("[strapi] POST /api/upload failed to reach the CMS", error);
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
    if (!res.ok) await logWriteFailure(path, res);
    return res.ok;
  } catch (error) {
    console.error(`[strapi] POST /api/${path} failed to reach the CMS`, error);
    return false;
  }
}

/**
 * Server-side only — never reaches the visitor, who gets the form's own
 * message.
 *
 * A rejected write used to collapse to `false` at the call site, which made a
 * stopped CMS, a bad payload and a token missing one permission all look
 * identical from the outside. The summit form spent a release "not working" for
 * exactly that reason: Strapi answered 403 because the API token predated the
 * `summit-application` content type, and nothing anywhere said so.
 *
 * 401/403 gets the explicit remedy because it is the one failure that is a
 * configuration mistake rather than an outage, and the one nobody guesses.
 */
async function logWriteFailure(path: string, res: Response) {
  const body = await res.text().catch(() => "");
  console.error(
    `[strapi] POST /api/${path} → ${res.status} ${res.statusText} ${body.slice(0, 300)}`,
  );
  if (res.status === 401 || res.status === 403) {
    console.error(
      `[strapi] That is a permissions answer, not an outage. STRAPI_API_TOKEN ` +
        `is ${API_TOKEN ? "set" : "MISSING"}. A custom token needs the create ` +
        `action for "${path}" ticked in Settings → API Tokens.`,
    );
  }
}
