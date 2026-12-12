import { Pool, type PoolClient } from 'pg';
import { SCHEMA } from './schema';
import { seedIfEmpty } from './seed';

/*
 * One SQL code path, two engines:
 *
 * - DATABASE_URL set  -> real Postgres via a pg pool. Transactions run
 *   concurrently and serialise on the slot row lock (SELECT ... FOR
 *   UPDATE). This is the production mode.
 *
 * - DATABASE_URL unset -> DEMO mode: embedded Postgres (PGlite, WASM)
 *   in memory (or COURTLY_DATA_DIR), seeded on boot. Same SQL, same
 *   constraints, same row locks — but PGlite is a single connection,
 *   so every statement is funnelled through a mutex queue and
 *   transactions effectively serialise. Correctness is identical
 *   (arguably stronger); concurrency throughput is not the point of
 *   demo mode. It exists so the product runs anywhere for screenshots
 *   and evaluation with zero setup.
 *
 * Code inside tx() MUST use the client it is handed, never db.query —
 * in demo mode that would deadlock on the mutex (by design, loudly).
 */

export interface QueryResult<T> {
  rows: T[];
  rowCount: number;
}

export interface Client {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<QueryResult<T>>;
}

export interface Db extends Client {
  mode: 'postgres' | 'demo';
  /** Multi-statement SQL (schema DDL). PGlite needs exec() for this. */
  exec(sql: string): Promise<void>;
  tx<T>(fn: (c: Client) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export const HOLD_SECONDS = 120; // 2-minute checkout hold
export const WAITLIST_HOLD_SECONDS = 600; // promoted waitlisters get 10 minutes

/** Hosted Postgres needs TLS; a local server usually has none. */
export function sslFor(conn: string | undefined): false | { rejectUnauthorized: false } {
  if (!conn) return false;
  if (/sslmode=disable/.test(conn) || /@(localhost|127\.0\.0\.1)(:\d+)?\//.test(conn)) return false;
  return { rejectUnauthorized: false };
}

function pgDb(conn: string): Db {
  const pool = new Pool({
    connectionString: conn,
    // DB_SCHEMA lets Courtly share a Postgres instance with other apps
    // (e.g. one free Render database) without table-name collisions.
    options: process.env.DB_SCHEMA ? `-c search_path=${process.env.DB_SCHEMA}` : undefined,
    ssl: sslFor(conn),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 8000,
  });
  const wrap = (q: Pool | PoolClient): Client => ({
    async query<T>(text: string, params: unknown[] = []) {
      const r = await q.query(text, params as never[]);
      return { rows: r.rows as T[], rowCount: r.rowCount ?? r.rows.length };
    },
  });
  const base = wrap(pool);
  return {
    mode: 'postgres',
    query: base.query,
    exec: async (sql: string) => { await pool.query(sql); },
    async tx<T>(fn: (c: Client) => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const out = await fn(wrap(client));
        await client.query('commit');
        return out;
      } catch (e) {
        try { await client.query('rollback'); } catch { /* connection already gone */ }
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

async function pgliteDb(dataDir?: string): Promise<Db> {
  // Dynamic import: keeps the WASM engine out of the production path.
  const { PGlite } = await import('@electric-sql/pglite');
  const pg = dataDir ? new PGlite(dataDir) : new PGlite();
  await pg.waitReady;

  // Mutex queue: one statement/transaction at a time on the single
  // connection, so a stray query can never slip inside someone else's
  // transaction and see uncommitted state.
  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(fn: () => Promise<T>): Promise<T> => {
    const run = queue.then(fn, fn);
    queue = run.then(() => undefined, () => undefined);
    return run;
  };

  const raw: Client = {
    async query<T>(text: string, params: unknown[] = []) {
      const r = await pg.query(text, params as never[]);
      const rows = r.rows as T[];
      return { rows, rowCount: rows.length || r.affectedRows || 0 };
    },
  };

  return {
    mode: 'demo',
    query: (text, params) => enqueue(() => raw.query(text, params)),
    exec: (sql: string) => enqueue(async () => { await pg.exec(sql); }),
    tx: <T>(fn: (c: Client) => Promise<T>): Promise<T> =>
      enqueue(async () => {
        await raw.query('begin');
        try {
          const out = await fn(raw);
          await raw.query('commit');
          return out;
        } catch (e) {
          try { await raw.query('rollback'); } catch { /* already aborted */ }
          throw e;
        }
      }),
    close: () => pg.close(),
  };
}

let instance: Db | null = null;
let ready: Promise<Db> | null = null;

/** Create (once) and initialise the database: schema + seed. */
export function getDb(): Promise<Db> {
  ready ??= (async () => {
    const conn = process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.DATABASE_URL_UNPOOLED;
    let db: Db;
    if (conn) {
      db = pgDb(conn);
    } else {
      if (process.env.COURTLY_REQUIRE_DB === '1') {
        throw new Error('DATABASE_URL is required (COURTLY_REQUIRE_DB=1) but not set.');
      }
      console.warn('[courtly] DATABASE_URL not set — DEMO mode: embedded Postgres, seeded data, resets on restart.');
      db = await pgliteDb(process.env.COURTLY_DATA_DIR || undefined);
    }
    if (conn && process.env.DB_SCHEMA) {
      await db.exec(`CREATE SCHEMA IF NOT EXISTS "${process.env.DB_SCHEMA.replace(/[^a-zA-Z0-9_]/g, '')}"`);
    }
    // Multi-statement DDL via exec (PGlite query() is single-statement).
    await db.exec(SCHEMA);
    await seedIfEmpty(db);
    instance = db;
    return db;
  })().catch((e: unknown) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Test hook: build an isolated in-memory demo database. */
export async function createTestDb(): Promise<Db> {
  const db = await pgliteDb(undefined);
  await db.exec(SCHEMA);
  await seedIfEmpty(db);
  return db;
}

export async function closeDb(): Promise<void> {
  const db = instance;
  instance = null;
  ready = null;
  if (db) await db.close();
}
