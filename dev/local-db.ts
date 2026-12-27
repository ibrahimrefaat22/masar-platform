/** The real migrations in an in-process PostgreSQL, with the few parts of Supabase they rely on. */
import { readdirSync, readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const MIGRATIONS = new URL('../supabase/migrations/', import.meta.url);

const SUPABASE_PARTS = `
  create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
  create schema auth; grant usage on schema auth to anon, authenticated;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text unique not null, secret text not null);
  create function auth.uid() returns uuid language sql stable as $$ select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid $$;
  create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
  create table auth.sessions (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users (id) on delete cascade);
  -- Supabase grants new public functions to everyone by default, so the migrations must take that back
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

/** With a folder the data stays between runs, and later migrations are added to it. */
export async function openDb(dataDir?: string) {
  const db = await PGlite.create(dataDir);
  const { rows } = await db.query<{ ready: boolean }>(
    `select to_regclass('auth.users') is not null as ready`,
  );
  if (!rows[0]?.ready) {
    await db.exec(SUPABASE_PARTS);
    await db.exec('create schema local; create table local.migrations (file text primary key)');
  }
  const done = new Set(
    (await db.query<{ file: string }>('select file from local.migrations')).rows.map((r) => r.file),
  );
  for (const file of readdirSync(MIGRATIONS)
    .filter((f) => f.endsWith('.sql') && !done.has(f))
    .sort()) {
    await db.exec(readFileSync(new URL(file, MIGRATIONS), 'utf8'));
    await db.query('insert into local.migrations values ($1)', [file]);
  }
  return db;
}

export class DbError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/** Calls a public function as a signed-in person, as a visitor when `userId` is null, or with the secret key when it is 'service'. */
export async function callAs<T = unknown>(
  db: PGlite,
  userId: string | null,
  fn: string,
  args: Record<string, unknown> = {},
  session?: string,
): Promise<T> {
  if (!/^[a-z_]+$/.test(fn)) throw new DbError('PT404', 'no_function');
  const names = Object.keys(args);
  if (names.some((n) => !/^[a-z_]+$/.test(n))) throw new DbError('PT400', 'bad_argument');
  // without a given session the call gets one of its own
  if (userId && userId !== 'service' && !session) {
    session = userId;
    await db.query(
      'insert into auth.sessions (id, user_id) select id, id from auth.users where id = $1 on conflict do nothing',
      [userId],
    );
  }
  try {
    return await db.transaction(async (tx) => {
      await tx.query(`select set_config('request.jwt.claims', $1, true)`, [
        userId && userId !== 'service'
          ? JSON.stringify({ sub: userId, role: 'authenticated', session_id: session })
          : '',
      ]);
      await tx.exec(
        `set local role ${userId === 'service' ? 'service_role' : userId ? 'authenticated' : 'anon'}`,
      );
      const { rows } = await tx.query<{ out: T }>(
        `select public.${fn}(${names.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as out`,
        names.map((n) => args[n]),
      );
      return rows[0]!.out;
    });
  } catch (e) {
    const err = e as { code?: string; message: string };
    throw new DbError(err.code ?? 'XX000', err.message);
  }
}
