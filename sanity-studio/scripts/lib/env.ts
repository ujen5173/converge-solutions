import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

const here = path.dirname(fileURLToPath(import.meta.url))

/** sanity-studio/ */
export const STUDIO_ROOT = path.resolve(here, '..', '..')
/** repo root (parent of sanity-studio/) */
export const REPO_ROOT = path.resolve(STUDIO_ROOT, '..')

// Credentials live in sanity-studio/.env (gitignored). Loaded once, at import time.
dotenv.config({ path: path.join(STUDIO_ROOT, '.env'), quiet: true })

export function requireEnv(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(
      `Missing required env var ${name}. Expected it in ${path.join(STUDIO_ROOT, '.env')}.`,
    )
  }
  return value
}

export const STRAPI_URL = process.env.STRAPI_URL ?? 'http://localhost:1337'
export const STRAPI_API_URL = `${STRAPI_URL.replace(/\/$/, '')}/api`
export const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN ?? ''
