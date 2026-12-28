import { loginToEmail, normalizeLogin } from '../shared/login.ts';
import { Fail, type Env } from './env.ts';
import { fileKey, identify, LARGEST } from './files.ts';
import { Session } from './session.ts';
import { createUser, deleteUser, rpc, setPassword, signIn, signOut } from './supabase.ts';

type Body = Record<string, unknown>;
type Handler = (c: {
  env: Env;
  request: Request;
  session: Session;
  body: Body;
  wait: (p: Promise<unknown>) => void;
}) => Promise<unknown>;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const uuid = (v: unknown) => {
  if (typeof v === 'string' && UUID.test(v)) return v;
  throw new Fail(400, 'bad_request');
};
const text = (v: unknown, max = 200) => {
  if (typeof v === 'string' && v.length <= max) return v;
  throw new Fail(400, 'bad_request');
};
const newPassword = (v: unknown) => {
  const p = text(v, 72);
  if (p.length < 10) throw new Fail(400, 'short_password');
  if (new TextEncoder().encode(p).length > 72) throw new Fail(400, 'long_password');
  return p;
};
const removeFiles = (env: Env, ids: string[]) => Promise.all(ids.map((id) => env.FILES.delete(fileKey(id))));

const routes: Record<string, Handler> = {
  'GET /api/courses': ({ env }) => rpc(env, 'site_courses', {}),

  'POST /api/sign-in': async ({ env, request, session, body }) => {
    const login = normalizeLogin(text(body.login)),
      password = text(body.password, 1000);
    const from = request.headers.get('cf-connecting-ip') ?? 'local';
    // the limit on a name alone is loose, or anyone who knows the name could keep its owner out
    for (const [limit, key] of [
      [env.SIGN_IN_LIMIT, `ip:${from}`],
      [env.SIGN_IN_LIMIT, `login:${login} ip:${from}`],
      [env.NAME_LIMIT, `login:${login}`],
    ] as const)
      if (limit && !(await limit.limit({ key })).success) throw new Fail(429, 'slow_down');
    // a stored password has 72 bytes at most, so a longer one is simply wrong
    const tokens =
      login && password && password.length <= 72 ? await signIn(env, loginToEmail(login), password) : null;
    if (!tokens) throw new Fail(401, 'wrong_sign_in');
    session.start(tokens);
    const me = await session.rpc('me');
    // a stopped account gets the same answer as a wrong password
    if (!me) {
      await signOut(env, tokens.access);
      session.end();
      throw new Fail(401, 'wrong_sign_in');
    }
    return me;
  },
  'POST /api/sign-out': async ({ session }) => {
    await session.signOut().catch(() => {});
    return null;
  },
  'GET /api/me': async ({ session }) => {
    const me = await session.rpc('me');
    if (!me) {
      session.end();
      throw new Fail(401, 'signed_out');
    }
    return me;
  },

  'GET /api/library': ({ session }) => session.rpc('library'),
  'POST /api/lesson': ({ session, body }) => session.rpc('lesson', { lesson: uuid(body.lesson) }),
  'POST /api/present': ({ session, body }) => session.rpc('present', { lesson: uuid(body.lesson) }),

  'POST /api/lesson/save': ({ session, body: b }) =>
    session.rpc('save_lesson', {
      course: text(b.course),
      sort: text(b.sort ?? 'lesson'),
      term: b.term,
      unit: b.unit,
      number: b.number,
      title_ar: text(b.title_ar),
      title_en: text(b.title_en),
      form: text(b.form ?? '', 300),
      fresh: b.fresh === true,
    }),
  'POST /api/lesson/remove': ({ session, body }) =>
    session.rpc('remove_lesson', { lesson: uuid(body.lesson) }),
  'POST /api/versions': ({ session, body: b }) =>
    session.rpc('versions', {
      course: text(b.course),
      lesson: b.lesson === null ? null : uuid(b.lesson),
      kind: text(b.kind),
    }),
  'POST /api/versions/restore': ({ session, body }) =>
    session.rpc('restore_version', { version: uuid(body.version) }),

  // One request per file. The version is recorded only after every file has arrived.
  'PUT /api/file': async ({ env, request, session }) => {
    const course = text(new URL(request.url).searchParams.get('course'));
    if (!(await session.rpc<boolean>('may_edit', { course }))) throw new Fail(403, 'not_allowed');
    if (Number(request.headers.get('content-length') ?? 0) > LARGEST) throw new Fail(413, 'too_large');
    const data = await request.arrayBuffer(),
      type = identify(data),
      id = crypto.randomUUID();
    await env.FILES.put(fileKey(id), data, { metadata: { at: Date.now() } }).catch((e: unknown) => {
      console.error('storage', e instanceof Error ? e.message : 'error');
      throw new Fail(503, 'storage_limit');
    });
    return { id, type, size: data.byteLength };
  },
  'POST /api/versions/add': async ({ env, session, body: b, wait }) => {
    if (!Array.isArray(b.files) || b.files.length > 80) throw new Fail(400, 'bad_request');
    const files = (b.files as Body[]).map((f) => ({
      id: uuid(f.id),
      type: text(f.type),
      size: Number(f.size),
    }));
    const made = await session.rpc<{ number: number; removed: string[] }>('add_version', {
      course: text(b.course),
      lesson: b.lesson === null ? null : uuid(b.lesson),
      kind: text(b.kind),
      files,
    });
    wait(removeFiles(env, made.removed));
    return { number: made.number };
  },

  'GET /api/owner/courses': ({ session }) => session.rpc('owner_courses'),
  'POST /api/owner/courses': ({ session, body }) => session.rpc('save_course', { course: body }),
  'POST /api/owner/courses/order': ({ session, body: b }) => {
    if (!Array.isArray(b.ids) || b.ids.length > 200) throw new Fail(400, 'bad_request');
    return session.rpc('order_courses', { ids: b.ids.map((i) => text(i)) });
  },
  'POST /api/owner/courses/show': ({ session, body: b }) =>
    session.rpc('show_course', { course: text(b.id), published: b.published === true }),
  'GET /api/owner/staff': ({ session }) => session.rpc('staff_list'),
  'POST /api/owner/staff/active': ({ session, body: b }) =>
    session.rpc('switch_staff', { person: uuid(b.id), active: b.active === true }),
  'POST /api/owner/staff': async ({ env, session, body: b }) => {
    await session.rpc('staff_list'); // refuses everyone but the owner before an account is touched
    const details = {
      name: text(b.name),
      role: text(b.role),
      active: b.active === true,
      edits: Array.isArray(b.edits) ? b.edits.map((e) => text(e)) : [],
    };
    const password = b.password ? newPassword(b.password) : null;
    if (b.id) {
      const person = (await session.rpc<{ id: string; login: string }[]>('staff_list')).find(
        (s) => s.id === b.id,
      );
      if (!person) throw new Fail(404, 'no_person');
      const mine = (await session.rpc<{ id: string }>('me')).id === person.id;
      await session.rpc('save_staff', { person: person.id, login: person.login, ...details });
      if (password) {
        await setPassword(env, person.id, password).catch(() => {
          throw new Fail(502, 'password_unchanged');
        });
        // a new password ends every session of that account, so the owner's own session starts again
        const tokens = mine ? await signIn(env, loginToEmail(person.login), password) : null;
        if (tokens) session.start(tokens);
      }
      return null;
    }
    const login = normalizeLogin(text(b.login));
    if (!login) throw new Fail(400, 'bad_login');
    if (!password) throw new Fail(400, 'short_password');
    const { id } = await createUser(env, loginToEmail(login), password);
    try {
      await session.rpc('save_staff', { person: id, login, ...details });
    } catch (e) {
      await deleteUser(env, id);
      throw e;
    }
    return null;
  },
};

/** Sends a stored file after the database confirms that this person may open it now. */
async function media(env: Env, request: Request, session: Session, id: string): Promise<Response> {
  if (!UUID.test(id)) throw new Fail(404, 'not_found');
  const page = session.token
    ? await session.rpc<Page | null>('open_page', { page: id }).catch((e) => {
        if (e instanceof Fail && e.status === 401) return rpc<Page | null>(env, 'open_page', { page: id });
        throw e;
      })
    : await rpc<Page | null>(env, 'open_page', { page: id });
  if (!page) throw new Fail(404, 'not_found'); // the same answer whether it is missing or locked
  const wantsDownload = new URL(request.url).searchParams.has('download');
  if (wantsDownload && page.kind !== 'homework') throw new Fail(403, 'not_allowed');
  const file = await env.FILES.get(fileKey(id), 'stream');
  if (!file) throw new Fail(404, 'not_found');
  return new Response(file, {
    headers: {
      'content-type': page.type,
      'cache-control': page.public ? 'public, max-age=300' : 'private, no-store',
      'content-disposition': wantsDownload ? 'attachment' : 'inline',
      'content-security-policy': "default-src 'none'; frame-ancestors 'self'",
      'cross-origin-resource-policy': 'same-origin',
    },
  });
}
interface Page {
  kind: string;
  type: string;
  public: boolean;
}

async function handle(request: Request, env: Env, wait: (p: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(request.url),
    session = new Session(env, request);
  let response: Response;
  try {
    if (request.method !== 'GET') {
      const origin = request.headers.get('origin');
      if (origin !== url.origin) throw new Fail(403, 'other_site');
    }
    if (url.pathname.startsWith('/media/')) {
      if (request.method !== 'GET') throw new Fail(405, 'not_found');
      response = await media(env, request, session, url.pathname.slice(7));
    } else {
      const route = routes[`${request.method} ${url.pathname}`];
      if (!route) throw new Fail(404, 'not_found');
      let body: Body = {};
      if (request.method === 'POST') {
        const parsed: unknown = await request.json().catch(() => ({}));
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed))
          throw new Fail(400, 'bad_request');
        body = parsed as Body;
      }
      response = Response.json(await route({ env, request, session, body, wait }), {
        headers: { 'cache-control': 'no-store' },
      });
    }
  } catch (e) {
    const fail = e instanceof Fail ? e : new Fail(500, 'unexpected');
    if (!(e instanceof Fail)) console.error('unexpected', e instanceof Error ? e.message : 'error');
    response = Response.json(
      { error: fail.message },
      { status: fail.status, headers: { 'cache-control': 'no-store' } },
    );
  }
  response.headers.set('x-content-type-options', 'nosniff');
  for (const c of session.cookies) response.headers.append('set-cookie', c);
  return response;
}

/** Once a day: keeps the free database awake and removes files whose upload was never finished. */
async function daily(env: Env) {
  await rpc(env, 'site_courses', {});
  let cursor: string | undefined,
    seen = 0;
  const unused: string[] = [];
  do {
    const page = await env.FILES.list({ prefix: 'f/', cursor });
    const old = page.keys
      .filter((k) => ((k.metadata as { at?: number } | undefined)?.at ?? 0) < Date.now() - 86_400_000)
      .map((k) => k.name.slice(2))
      .filter((id) => UUID.test(id));
    seen += old.length;
    if (old.length)
      unused.push(
        ...(await rpc<string[]>(env, 'unused_files', { ids: old }, undefined, env.SUPABASE_SECRET_KEY)),
      );
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  // an empty or wrong database would make every file look unused
  if (unused.length && (unused.length === seen || (unused.length > 100 && unused.length > seen / 2)))
    return console.error('clean-up stopped: most files look unused', unused.length, seen);
  await removeFiles(env, unused);
}

export default {
  fetch: (request: Request, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) =>
    handle(request, env, (p) => ctx.waitUntil(p)),
  scheduled: (_event: unknown, env: Env, ctx: { waitUntil(p: Promise<unknown>): void }) =>
    ctx.waitUntil(daily(env)),
};
