/** Answers the few Supabase HTTP calls the worker makes, backed by the real migrations. Local work and tests only. */
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { callAs, DbError } from './local-db.ts';

export const LOCAL_URL = 'http://supabase.local';
export const PUBLIC_KEY = 'local-public',
  SECRET_KEY = 'local-secret';

const hash = (password: string, salt = randomBytes(16)) =>
  `${salt.toString('hex')}:${scryptSync(password, salt, 32).toString('hex')}`;
const matches = (password: string, stored: string) => {
  const [salt, key] = stored.split(':') as [string, string];
  return timingSafeEqual(scryptSync(password, Buffer.from(salt, 'hex'), 32), Buffer.from(key, 'hex'));
};
const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

export function localSupabase(db: PGlite) {
  const access = new Map<string, { user: string; session: string; until: number }>(),
    renewals = new Map<string, { user: string; session: string; until?: number }>();
  let lifetime = 3600_000;
  const issue = async (user: string, session?: string) => {
    session ??= (
      await db.query<{ id: string }>('insert into auth.sessions (user_id) values ($1) returning id', [user])
    ).rows[0]!.id;
    const a = randomUUID(),
      r = randomUUID();
    access.set(a, { user, session, until: Date.now() + lifetime });
    renewals.set(r, { user, session });
    return json(200, { access_token: a, refresh_token: r });
  };

  async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url),
      key = request.headers.get('apikey');
    if (key !== PUBLIC_KEY && key !== SECRET_KEY) return json(401, { message: 'Invalid API key' });
    const bearer = request.headers.get('authorization')?.slice(7);
    const body = (await request.json().catch(() => ({}))) as Record<string, any>;

    if (url.pathname === '/auth/v1/token') {
      if (url.searchParams.get('grant_type') === 'refresh_token') {
        const from = renewals.get(body.refresh_token),
          alive =
            from &&
            (from.until ?? Infinity) > Date.now() &&
            (await db.query('select 1 from auth.sessions where id = $1', [from.session])).rows.length > 0;
        // like the real service: two requests at the same moment may use one token
        if (from) from.until ??= Date.now() + 10_000;
        return from && alive
          ? issue(from.user, from.session)
          : json(400, { error_code: 'refresh_token_not_found' });
      }
      const { rows } = await db.query<{ id: string; secret: string }>(
        'select id, secret from auth.users where email = $1',
        [body.email],
      );
      return rows[0] && matches(body.password, rows[0].secret)
        ? issue(rows[0].id)
        : json(400, { error_code: 'invalid_credentials' });
    }
    if (url.pathname === '/auth/v1/logout') {
      // like the real service: the session goes, the access token itself stays valid until it expires
      const from = bearer ? access.get(bearer) : undefined;
      if (!from || from.until < Date.now()) return json(403, { error_code: 'bad_jwt' });
      await db.query('delete from auth.sessions where id = $1', [from.session]);
      return json(204);
    }

    if (url.pathname.startsWith('/auth/v1/admin/users')) {
      if (key !== SECRET_KEY) return json(403, { error_code: 'not_admin' });
      const id = url.pathname.split('/')[5];
      if (request.method === 'POST') {
        try {
          return json(
            200,
            (
              await db.query('insert into auth.users (email, secret) values ($1, $2) returning id', [
                body.email,
                hash(body.password),
              ])
            ).rows[0],
          );
        } catch {
          return json(422, { error_code: 'email_exists' });
        }
      }
      if (request.method === 'PUT') {
        await db.query('update auth.users set secret = $2 where id = $1', [id, hash(body.password)]);
        await db.query('delete from auth.sessions where user_id = $1', [id]);
      }
      if (request.method === 'DELETE') await db.query('delete from auth.users where id = $1', [id]);
      return json(200, { id });
    }

    const fn = /^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(url.pathname)?.[1];
    if (!fn) return json(404, { message: 'Not found' });
    let user: string | null = null,
      from: string | undefined;
    if (bearer && bearer !== key) {
      const session = access.get(bearer);
      if (!session || session.until < Date.now())
        return json(401, { code: 'PGRST303', message: 'JWT expired' });
      user = session.user;
      from = session.session;
    }
    try {
      const out = await callAs(db, key === SECRET_KEY && !user ? 'service' : user, fn, body, from);
      return out === '' || out === undefined ? json(204) : json(200, out);
    } catch (e) {
      const { code, message } = e as DbError;
      const status = /^PT\d{3}$/.test(code)
        ? Number(code.slice(2))
        : code === '42501'
          ? user
            ? 403
            : 401
          : code === '42883'
            ? 404
            : 400;
      return json(status, { code, message });
    }
  }

  return {
    handle,
    /** Ends every current access token, as if an hour had passed. */
    expire: () =>
      access.forEach((s) => {
        s.until = 0;
      }),
    forgetRenewals: () => renewals.clear(),
    addUser: async (email: string, password: string) =>
      (
        await db.query<{ id: string }>(
          'insert into auth.users (email, secret) values ($1, $2) returning id',
          [email, hash(password)],
        )
      ).rows[0]!.id,
  };
}

export function memoryFiles() {
  const store = new Map<string, { data: ArrayBuffer; metadata?: { at: number } }>();
  return {
    store,
    get: async (key: string) => {
      const f = store.get(key);
      return f ? new Blob([f.data]).stream() : null;
    },
    put: async (key: string, data: ArrayBuffer, options?: { metadata?: { at: number } }) => {
      store.set(key, { data, metadata: options?.metadata });
    },
    delete: async (key: string) => {
      store.delete(key);
    },
    list: async ({ prefix }: { prefix: string }) => ({
      keys: [...store]
        .filter(([k]) => k.startsWith(prefix))
        .map(([name, f]) => ({ name, metadata: f.metadata })),
      list_complete: true,
    }),
  };
}

/** The same store in a folder, for a library that stays on this computer. */
export function diskFiles(folder: string) {
  mkdirSync(folder, { recursive: true });
  const path = (key: string) => join(folder, key.replaceAll('/', '_'));
  return {
    get: async (key: string) =>
      existsSync(path(key))
        ? (Readable.toWeb(createReadStream(path(key))) as unknown as ReadableStream)
        : null,
    put: async (key: string, data: ArrayBuffer) => {
      await writeFile(path(key) + '.part', new Uint8Array(data));
      await rename(path(key) + '.part', path(key));
    },
    delete: async (key: string) => rm(path(key), { force: true }),
    list: async () => ({ keys: [], list_complete: true }),
  };
}
