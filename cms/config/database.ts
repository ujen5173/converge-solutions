import fs from 'fs';
import path from 'path';

import type { Core } from '@strapi/strapi';

/**
 * PostgreSQL is the only supported client.
 *
 * The previous config defaulted to SQLite when `DATABASE_CLIENT` was unset,
 * which meant a deploy that forgot the env var came up silently on an ephemeral
 * file in `.tmp/` and lost every contact submission and job application on the
 * next restart. There is no default now — a missing `DATABASE_URL`/`DATABASE_HOST`
 * fails the boot instead of quietly succeeding on the wrong database.
 */
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '0.0.0.0'];

type Env = Core.Config.Shared.ConfigParams['env'];

/**
 * Read a CA bundle off disk.
 *
 * Supabase (and several other managed providers) sign their database
 * certificates with a private root that isn't in Node's trust store, so a
 * plain `rejectUnauthorized: true` fails with SELF_SIGNED_CERT_IN_CHAIN. The
 * usual workaround is to turn verification off, which keeps the wire encrypted
 * but accepts any certificate — that is, it drops exactly the guarantee that
 * makes TLS worth having on a connection carrying job applicants' data.
 *
 * Pointing `DATABASE_SSL_CA_FILE` at the provider's root instead keeps full
 * verification on. `DATABASE_SSL_CA` still takes an inline PEM for platforms
 * that only offer environment variables.
 */
const readCaFile = (env: Env): string | undefined => {
  const file = env('DATABASE_SSL_CA_FILE', undefined);
  if (!file) return undefined;

  const resolved = path.isAbsolute(file) ? file : path.join(process.cwd(), file);
  try {
    return fs.readFileSync(resolved, 'utf8');
  } catch {
    throw new Error(
      `[database] DATABASE_SSL_CA_FILE points at "${resolved}", which could not be read. ` +
        'Fix the path or unset the variable — silently falling back would mean ' +
        'connecting without verifying the server certificate.',
    );
  }
};

const sslOptions = (env: Env) => ({
  key: env('DATABASE_SSL_KEY', undefined),
  cert: env('DATABASE_SSL_CERT', undefined),
  ca: readCaFile(env) ?? env('DATABASE_SSL_CA', undefined),
  capath: env('DATABASE_SSL_CAPATH', undefined),
  cipher: env('DATABASE_SSL_CIPHER', undefined),
  rejectUnauthorized: env.bool('DATABASE_SSL_REJECT_UNAUTHORIZED', true),
});

const hostOf = (connectionString: string | undefined, fallback: string) => {
  if (!connectionString) return fallback;
  try {
    return new URL(connectionString).hostname;
  } catch {
    return fallback;
  }
};

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Database => {
  const connectionString = env('DATABASE_URL');

  // A connection string wins outright; managed providers (Neon, Supabase, RDS,
  // Railway) hand you one and mixing it with discrete host/port fields is how
  // you end up connecting to localhost in production.
  const connection = connectionString
    ? { connectionString }
    : {
        host: env('DATABASE_HOST', 'localhost'),
        port: env.int('DATABASE_PORT', 5432),
        database: env('DATABASE_NAME', 'converge'),
        user: env('DATABASE_USERNAME', 'converge'),
        password: env('DATABASE_PASSWORD'),
      };

  const host = hostOf(connectionString, env('DATABASE_HOST', 'localhost'));
  const isLocal = LOCAL_HOSTS.includes(host);

  /**
   * TLS defaults to on for any non-local host, and `DATABASE_SSL=false` cannot
   * turn it off for one.
   *
   * Postgres speaks plaintext perfectly happily, so an unencrypted connection
   * to a managed provider fails nowhere and looks completely normal — while
   * every row, and the password used to fetch it, crosses the open internet in
   * the clear. This project's rows are contact messages and job applications:
   * names, emails, phone numbers, CV links. Opting out has to be impossible
   * rather than a one-word edit, so the env var is only consulted when the
   * database is on this machine.
   */
  const ssl = isLocal ? env.bool('DATABASE_SSL', false) && sslOptions(env) : sslOptions(env);

  if (!isLocal && !env.bool('DATABASE_SSL', true)) {
    // eslint-disable-next-line no-console
    console.warn(`[database] DATABASE_SSL=false ignored — "${host}" is remote, so TLS stays on.`);
  }

  return {
    connection: {
      client: 'postgres',
      connection: {
        ...connection,
        schema: env('DATABASE_SCHEMA', 'public'),
        ssl,
      },
      pool: {
        min: env.int('DATABASE_POOL_MIN', 2),
        max: env.int('DATABASE_POOL_MAX', 10),
      },
      acquireConnectionTimeout: env.int('DATABASE_CONNECTION_TIMEOUT', 60000),
    },
  } as Core.Config.Database;
};

export default config;
