import { beforeAll, describe, expect, test, vi } from 'vitest';
import { localWorker } from '../../dev/local-worker.ts';

type Local = Awaited<ReturnType<typeof localWorker>>;
let local: Local;
const SITE = 'https://masar.test',
  PASSWORD = 'sample-password-1';
const WEBP = new Uint8Array([...'RIFF0000WEBPVP8 sample'].map((c) => c.charCodeAt(0))),
  PDF = new TextEncoder().encode('%PDF-1.7 sample');

/** A browser with its own cookies. */
function browser() {
  const jar = new Map<string, string>();
  const send = async (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) => {
    const raw = body instanceof Uint8Array;
    const res = await local.fetch(
      new Request(SITE + path, {
        method,
        headers: {
          ...(method !== 'GET' && { origin: SITE }),
          cookie: [...jar].map((c) => c.join('=')).join('; '),
          ...headers,
        },
        body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
      }),
    );
    for (const c of res.headers.getSetCookie()) {
      const [pair] = c.split(';'),
        at = pair!.indexOf('=');
      if (/Max-Age=0/.test(c)) jar.delete(pair!.slice(0, at));
      else jar.set(pair!.slice(0, at), pair!.slice(at + 1));
    }
    return res;
  };
  const ok = async (method: string, path: string, body?: unknown) => {
    const res = await send(method, path, body);
    if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`);
    return res.json() as Promise<any>;
  };
  return {
    jar,
    send,
    ok,
    signIn: (login: string, password = PASSWORD) => send('POST', '/api/sign-in', { login, password }),
  };
}
const owner = () => people.owner!,
  people: Record<string, ReturnType<typeof browser>> = {};
let lesson: string, slides: { id: string }[], homework: { id: string }, answers: { id: string };
const upload = (who: ReturnType<typeof browser>, data: Uint8Array, course = 'bac-one') =>
  who.ok('PUT', `/api/file?course=${course}`, data);

beforeAll(async () => {
  local = await localWorker();
  await local.addOwner('owner', PASSWORD, 'Sample owner');
  people.owner = browser();
  expect((await people.owner.signIn('Owner')).status).toBe(200);
  for (const id of ['bac-one', 'bac-two'])
    await owner().ok('POST', '/api/owner/courses', { id, type: 'bac', name_ar: id, name_en: id });
  await owner().ok('POST', '/api/owner/staff', {
    login: '01000000001',
    password: PASSWORD,
    name: 'Sample instructor',
    role: 'instructor',
    active: true,
  });
  await owner().ok('POST', '/api/owner/staff', {
    login: 'super.one',
    password: PASSWORD,
    name: 'Sample supervisor',
    role: 'supervisor',
    active: true,
    edits: ['bac-one'],
  });
  for (const [who, login] of [
    ['instructor', '+20 100 000 0001'],
    ['supervisor', 'super.one'],
  ] as const) {
    people[who] = browser();
    expect((await people[who].signIn(login)).status).toBe(200);
  }
  lesson = await owner().ok('POST', '/api/lesson/save', {
    course: 'bac-one',
    term: 1,
    unit: 1,
    number: 1,
    title_ar: 'درس',
    title_en: 'Lesson',
  });
  slides = [await upload(owner(), WEBP), await upload(owner(), WEBP)];
  homework = await upload(owner(), PDF);
  answers = await upload(owner(), PDF);
  for (const [kind, files] of [
    ['slides', slides],
    ['homework', [homework]],
    ['homework_answers', [answers]],
  ] as const)
    await owner().ok('POST', '/api/versions/add', { course: 'bac-one', lesson, kind, files });
});

describe('sign-in', () => {
  test('cookies are unreadable by scripts and stay on this site', async () => {
    const res = await browser().signIn('owner');
    for (const c of res.headers.getSetCookie())
      expect(c).toMatch(/^__Host-.*; HttpOnly; Secure; SameSite=Strict/);
    expect(await res.text()).not.toMatch(/token/);
  });
  test('a wrong password, an unknown name and a stopped account look the same', async () => {
    await owner().ok('POST', '/api/owner/staff', {
      login: 'stopped.one',
      password: PASSWORD,
      name: 'Sample stopped',
      role: 'instructor',
      active: false,
    });
    const answersSeen = await Promise.all([
      browser().signIn('owner', 'wrong-password'),
      browser().signIn('nobody'),
      browser().signIn('stopped.one'),
    ]);
    for (const res of answersSeen) {
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'wrong_sign_in' });
    }
  });
  test('an expired session renews itself, and ends when it cannot', async () => {
    const b = browser();
    await b.signIn('owner');
    const before = [...b.jar.values()];
    local.supabase.expire();
    expect((await b.send('GET', '/api/library')).status).toBe(200);
    expect([...b.jar.values()]).not.toEqual(before);
    local.supabase.expire();
    local.supabase.forgetRenewals();
    expect((await b.send('GET', '/api/library')).status).toBe(401);
    expect(b.jar.size).toBe(0);
    for (const [who, login] of [
      ['owner', 'owner'],
      ['instructor', '01000000001'],
      ['supervisor', 'super.one'],
    ] as const)
      await people[who]!.signIn(login);
  });
  test('signing out ends the session', async () => {
    const b = browser();
    await b.signIn('owner');
    const copied = [...b.jar].map((c) => c.join('=')).join('; ');
    await b.ok('POST', '/api/sign-out');
    expect(
      (
        await browser().send('GET', '/api/library', undefined, {
          cookie: copied.replace(/__Host-masar-r=[^;]*/, ''),
        })
      ).status,
    ).toBe(401);
  });
  test('signing out with an expired token still ends the session', async () => {
    const b = browser();
    await b.signIn('owner');
    const copied = [...b.jar].map((c) => c.join('=')).join('; ');
    local.supabase.expire();
    await b.ok('POST', '/api/sign-out');
    expect(b.jar.size).toBe(0);
    expect((await browser().send('GET', '/api/library', undefined, { cookie: copied })).status).toBe(401);
    for (const [who, login] of [
      ['owner', 'owner'],
      ['instructor', '01000000001'],
      ['supervisor', 'super.one'],
    ] as const)
      await people[who]!.signIn(login);
  });
  test('two requests at the moment of renewal both succeed', async () => {
    const b = browser();
    await b.signIn('owner');
    local.supabase.expire();
    const cookie = [...b.jar].map((c) => c.join('=')).join('; '),
      ask = () => browser().send('GET', '/api/library', undefined, { cookie });
    expect([(await ask()).status, (await ask()).status]).toEqual([200, 200]);
    for (const [who, login] of [
      ['owner', 'owner'],
      ['instructor', '01000000001'],
      ['supervisor', 'super.one'],
    ] as const)
      await people[who]!.signIn(login);
  });
  test('a wrong key is not called a wrong password, and signs nobody out', async () => {
    const b = browser();
    await b.signIn('owner');
    const key = local.env.SUPABASE_KEY;
    local.env.SUPABASE_KEY = 'replaced';
    const seen = [
      await browser().signIn('owner'),
      await b.send('GET', '/api/me'),
      await browser().send('GET', '/api/courses'),
    ].map((r) => r.status);
    local.env.SUPABASE_KEY = key;
    expect(seen).toEqual([502, 502, 502]);
    expect((await b.send('GET', '/api/me')).status).toBe(200);
  });
  test('wrong tries from elsewhere do not keep the owner of the name out', async () => {
    const used: Record<string, number> = {};
    local.env.SIGN_IN_LIMIT = {
      limit: async ({ key }) => ({ success: (used[key] = (used[key] ?? 0) + 1) <= 10 }),
    };
    const from = (ip: string, password: string) =>
      browser().send('POST', '/api/sign-in', { login: 'owner', password }, { 'cf-connecting-ip': ip });
    for (let i = 0; i < 11; i++) await from('1.1.1.1', 'wrong-password');
    expect((await from('1.1.1.1', PASSWORD)).status).toBe(429);
    expect((await from('2.2.2.2', PASSWORD)).status).toBe(200);
    delete local.env.SIGN_IN_LIMIT;
  });
  test('a new password closes sessions that are already open, but not the owner who set it', async () => {
    const add = (extra: object) =>
      owner().ok('POST', '/api/owner/staff', {
        login: 'new.pass',
        name: 'Sample person',
        role: 'instructor',
        active: true,
        ...extra,
      });
    await add({ password: PASSWORD });
    const b = browser();
    await b.signIn('new.pass');
    expect((await b.send('GET', '/api/library')).status).toBe(200);
    const list = await owner().ok('GET', '/api/owner/staff'),
      find = (login: string) => list.find((s: any) => s.login === login).id;
    await add({ id: find('new.pass'), password: 'another-password' });
    expect((await b.send('GET', '/api/library')).status).toBe(401);
    expect((await b.signIn('new.pass', 'another-password')).status).toBe(200);
    await owner().ok('POST', '/api/owner/staff', {
      id: find('owner'),
      name: 'Sample owner',
      role: 'owner',
      active: true,
      password: PASSWORD,
    });
    expect((await owner().send('GET', '/api/owner/staff')).status).toBe(200);
  });
  test('too many attempts are slowed down', async () => {
    local.env.SIGN_IN_LIMIT = { limit: async () => ({ success: false }) };
    expect((await browser().signIn('owner')).status).toBe(429);
    delete local.env.SIGN_IN_LIMIT;
  });
  test('another site cannot send requests', async () => {
    for (const origin of ['https://other.test', 'null'])
      expect((await owner().send('POST', '/api/sign-out', {}, { origin })).status).toBe(403);
    expect((await local.fetch(new Request(`${SITE}/api/sign-out`, { method: 'POST' }))).status).toBe(403);
  });
});

describe('protected files', () => {
  test('a direct link needs a session', async () => {
    for (const f of [...slides, homework, answers])
      expect((await browser().send('GET', `/media/${f.id}`)).status).toBe(404);
    const res = await people.instructor!.send('GET', `/media/${slides[0]!.id}`);
    expect([res.status, res.headers.get('content-type'), res.headers.get('cache-control')]).toEqual([
      200,
      'image/webp',
      'private, no-store',
    ]);
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(WEBP);
  });
  test('only homework can be downloaded', async () => {
    const get = (id: string) => people.instructor!.send('GET', `/media/${id}?download`);
    const res = await get(homework.id);
    expect([res.status, res.headers.get('content-disposition')]).toEqual([200, 'attachment']);
    for (const f of [slides[0]!, answers]) expect((await get(f.id)).status).toBe(403);
  });
  test('stopping an account closes files on the very next request', async () => {
    const [person] = (await owner().ok('GET', '/api/owner/staff')).filter(
      (s: any) => s.login === '01000000001',
    );
    const set = (active: boolean) => owner().ok('POST', '/api/owner/staff', { ...person, active });
    await set(false);
    expect((await people.instructor!.send('GET', `/media/${slides[0]!.id}`)).status).toBe(404);
    expect((await people.instructor!.send('POST', '/api/present', { lesson })).status).toBe(401);
    await set(true);
    expect((await people.instructor!.send('GET', `/media/${slides[0]!.id}`)).status).toBe(200);
  });
  test('the presenting screen gets no answer keys', async () => {
    const text = JSON.stringify(await people.instructor!.ok('POST', '/api/present', { lesson }));
    expect(text).toContain(slides[1]!.id);
    for (const f of [homework, answers]) expect(text).not.toContain(f.id);
  });
  test('odd addresses are refused quietly', async () => {
    for (const path of ['/media/', '/media/../api/me', '/media/x', `/media/${lesson}`, '/api/nothing'])
      expect([401, 404]).toContain((await browser().send('GET', path)).status);
  });
});

describe('changing content', () => {
  test('a supervisor uploads to assigned courses only, and an instructor to none', async () => {
    expect(await upload(people.supervisor!, WEBP)).toMatchObject({ type: 'image/webp' });
    expect((await people.supervisor!.send('PUT', '/api/file?course=bac-two', WEBP)).status).toBe(403);
    expect((await people.instructor!.send('PUT', '/api/file?course=bac-one', WEBP)).status).toBe(403);
    expect((await browser().send('PUT', '/api/file?course=bac-one', WEBP)).status).toBe(401);
  });
  test('the type is read from the content', async () => {
    const html = new TextEncoder().encode('<script>alert(1)</script>');
    expect(
      (await owner().send('PUT', '/api/file?course=bac-one', html, { 'content-type': 'image/webp' })).status,
    ).toBe(415);
    const big = new Uint8Array(4 * 1024 * 1024 + 1);
    big.set(WEBP);
    expect((await owner().send('PUT', '/api/file?course=bac-one', big)).status).toBe(413);
  });
  test('a file cannot be claimed by a second version', async () => {
    expect(
      (
        await people.supervisor!.send('POST', '/api/versions/add', {
          course: 'bac-one',
          lesson,
          kind: 'exam',
          files: [{ ...answers, type: 'application/pdf', size: 1 }],
        })
      ).ok,
    ).toBe(false);
  });
  test('files of dropped versions are deleted, and unfinished uploads are cleaned daily', async () => {
    const first = await upload(owner(), PDF),
      add = (f: object) =>
        owner().ok('POST', '/api/versions/add', { course: 'bac-one', lesson, kind: 'exam', files: [f] });
    await add(first);
    for (let i = 0; i < 3; i++) await add(await upload(owner(), PDF));
    await local.settled();
    expect(local.files.store.has(`f/${first.id}`)).toBe(false);
    const forgotten = await upload(owner(), PDF),
      fresh = await upload(owner(), PDF);
    local.files.store.get(`f/${forgotten.id}`)!.metadata = { at: Date.now() - 90_000_000 };
    local.files.store.get(`f/${slides[0]!.id}`)!.metadata = { at: Date.now() - 90_000_000 };
    await local.daily();
    expect([forgotten, fresh, slides[0]!].map((f) => local.files.store.has(`f/${f.id}`))).toEqual([
      false,
      true,
      true,
    ]);
  });
});

test('the daily clean-up stops when the database knows none of the files', async () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
  const names = Array.from({ length: 150 }, () => `f/${crypto.randomUUID()}`);
  for (const n of names) await local.files.put(n, new ArrayBuffer(1), { metadata: { at: 0 } });
  await local.daily();
  expect(names.every((n) => local.files.store.has(n))).toBe(true);
  expect(quiet).toHaveBeenCalled();
  quiet.mockRestore();
  names.forEach((n) => local.files.store.delete(n));
});

test('it stops for a small store too, when every old file looks unused', async () => {
  const quiet = vi.spyOn(console, 'error').mockImplementation(() => {}),
    list = local.files.list,
    name = `f/${crypto.randomUUID()}`;
  await local.files.put(name, new ArrayBuffer(1), { metadata: { at: 0 } });
  local.files.list = async () => ({ keys: [{ name, metadata: { at: 0 } }], list_complete: true });
  await local.daily();
  local.files.list = list;
  quiet.mockRestore();
  expect(local.files.store.has(name)).toBe(true);
  local.files.store.delete(name);
});

describe('one change at a time', () => {
  test('order, visibility and stopping change nothing else', async () => {
    const rows = await owner().ok('GET', '/api/owner/courses');
    await owner().ok('POST', '/api/owner/courses', { ...rows[0], name_ar: 'اسم جديد' });
    await owner().ok('POST', '/api/owner/courses/order', { ids: rows.map((c: any) => c.id).reverse() });
    const now = await owner().ok('GET', '/api/owner/courses');
    expect(now.map((c: any) => c.id)).toEqual(rows.map((c: any) => c.id).reverse());
    expect(now.find((c: any) => c.id === rows[0].id).name_ar).toBe('اسم جديد');
    const show = (id: string) => owner().send('POST', '/api/owner/courses/show', { id, published: true });
    const res = await show(rows[0].id);
    expect([res.status, await res.json()]).toEqual([400, { error: 'course_incomplete' }]);
    expect((await show('no-such')).status).toBe(404);
    const find = async () =>
      (await owner().ok('GET', '/api/owner/staff')).find((s: any) => s.login === 'super.one');
    const person = await find();
    for (const active of [false, true])
      await owner().ok('POST', '/api/owner/staff/active', { id: person.id, active });
    expect(await find()).toEqual(person);
    expect(
      (await people.supervisor!.send('POST', '/api/owner/staff/active', { id: person.id, active: true }))
        .status,
    ).toBe(403);
  });
  test('a new lesson never replaces one that is already there, and an empty one can be deleted', async () => {
    const add = (extra = {}) =>
      owner().send('POST', '/api/lesson/save', {
        course: 'bac-one',
        term: 1,
        unit: 9,
        number: 1,
        title_ar: '',
        title_en: '',
        fresh: true,
        ...extra,
      });
    const made = await (await add()).json();
    expect((await add({ title_ar: 'غيره' })).status).toBe(409);
    expect(await (await add({ number: 100 })).json()).toEqual({ error: 'bad_place' });
    expect((await people.instructor!.send('POST', '/api/lesson/remove', { lesson: made })).status).toBe(403);
    expect((await owner().send('POST', '/api/lesson/remove', { lesson: made })).status).toBe(200);
    expect((await owner().send('POST', '/api/lesson/remove', { lesson: made })).status).toBe(404);
    const res = await owner().send('POST', '/api/lesson/remove', { lesson });
    expect([res.status, await res.json()]).toEqual([409, { error: 'lesson_has_files' }]);
  });
  test('a full store says so', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {}),
      put = local.files.put;
    local.files.put = async () => {
      throw new Error('KV put() limit exceeded for the day.');
    };
    const res = await owner().send('PUT', '/api/file?course=bac-one', WEBP);
    local.files.put = put;
    quiet.mockRestore();
    expect([res.status, await res.json()]).toEqual([503, { error: 'storage_limit' }]);
  });
});

describe('owner pages', () => {
  test('are closed to everyone else', async () => {
    for (const who of ['supervisor', 'instructor'])
      for (const [method, path] of [
        ['GET', '/api/owner/staff'],
        ['POST', '/api/owner/staff'],
        ['GET', '/api/owner/courses'],
        ['POST', '/api/owner/courses'],
      ] as const)
        expect(
          (
            await people[who]!.send(
              method,
              path,
              method === 'POST'
                ? { login: 'new.one', password: PASSWORD, name: 'Sample name', role: 'owner', active: true }
                : undefined,
            )
          ).status,
        ).toBe(403);
  });
  test('a refused account leaves nothing behind', async () => {
    const add = (login: string, extra = {}) =>
      owner().send('POST', '/api/owner/staff', {
        login,
        password: PASSWORD,
        name: 'Sample person',
        role: 'instructor',
        active: true,
        ...extra,
      });
    expect((await add('half.made', { name: 'x' })).status).toBe(400);
    expect((await add('half.made')).status).toBe(200);
    expect((await add('half.made')).status).toBe(409);
    expect((await add('short.pass', { password: 'short' })).status).toBe(400);
  });
  test('an unexpected failure says nothing about the system', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const get = local.files.get;
    local.files.get = async () => {
      throw new Error('secret detail');
    };
    const res = await people.instructor!.send('GET', `/media/${slides[0]!.id}`);
    local.files.get = get;
    quiet.mockRestore();
    expect([res.status, await res.json()]).toEqual([500, { error: 'unexpected' }]);
  });
});
