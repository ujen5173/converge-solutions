import { createClient, type SanityClient } from "@sanity/client";

/**
 * Sanity read client — the content source of record for the whole site.
 *
 * SECURITY: every value here is server-only. None carry the `NEXT_PUBLIC_`
 * prefix, so nothing about Sanity — least of all the read token — is ever bundled
 * into client JavaScript. Content getters run inside async Server Components, so
 * the query and the token stay on the server; the browser only ever receives
 * rendered HTML. This is why the CSP needs no `connect-src` entry for Sanity.
 *
 * The token is read-only (create it with the **Viewer** role). It is required only
 * because the `production` dataset is private; make the dataset public and reads
 * work with no token at all.
 */

const projectId = process.env.SANITY_PROJECT_ID ?? "v0etj5lk";
const dataset = process.env.SANITY_DATASET ?? "production";
// Pin query behaviour to a date so a future API default can't silently change results.
const apiVersion = process.env.SANITY_API_VERSION ?? "2024-10-01";
const token = process.env.SANITY_API_READ_TOKEN;

export const client: SanityClient = createClient({
  projectId,
  dataset,
  apiVersion,
  // Served from Sanity's global edge CDN — fast, and the response is cacheable.
  useCdn: true,
  // Never surface drafts. Published is the only perspective the public site should see.
  perspective: "published",
  // Present for the private dataset; harmless (and unused) once the dataset is public.
  token,
  // No Content Source Maps / stega — this is a plain read client, not Presentation.
  stega: false,
});

/**
 * Run a GROQ query, returning `null` on any failure (network, auth, timeout) so
 * callers fall back to bundled seed content — the same contract the old Strapi
 * `fetchApi` had, preserving the "renders correctly with the CMS down" guarantee.
 *
 * `next.revalidate` gives every query the site's 60s ISR cadence: a page is served
 * from cache and refreshed at most once a minute, so a burst of traffic hits the
 * cache, not Sanity.
 */
export async function sanityFetch<T>(
  query: string,
  params: Record<string, unknown> = {},
): Promise<T | null> {
  try {
    return await client.fetch<T>(query, params, {
      next: { revalidate: 60 },
    });
  } catch (error) {
    console.error("[sanity] read failed — falling back to seed content", error);
    return null;
  }
}
