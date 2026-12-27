import { Fail, type Env } from './env.ts';

export interface Tokens {
  access: string;
  refresh: string;
}

const call = (
  env: Env,
  path: string,
  init: { method?: string; key?: string; token?: string; body?: unknown },
) => {
  const key = init.key ?? env.SUPABASE_KEY;
  const bearer = init.token ?? (key.startsWith('sb_') ? undefined : key);
  const sent = fetch(env.SUPABASE_URL + path, {
    method: init.method ?? 'POST',
    headers: {
      apikey: key,
      'content-type': 'application/json',
      ...(bearer && { authorization: `Bearer ${bearer}` }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  return sent.catch(() => {
    throw new Fail(502, 'database_unavailable');
  });
};

/** Runs a database function. The database decides what this person may do. */
export async function rpc<T>(env: Env, fn: string, args: object, token?: string, key?: string): Promise<T> {
  const res = await call(env, `/rest/v1/rpc/${fn}`, { token, key, body: args });
  const text = await res.text();
  if (res.ok) return (text ? JSON.parse(text) : null) as T;
  const code = /"message"\s*:\s*"([a-z_]+)"/.exec(text)?.[1];
  if (code) throw new Fail(res.status, code);
  if (res.status === 401 && token) throw new Fail(401, 'expired');
  // a visitor needs no session, so this is a wrong or replaced key
  if (res.status === 401) throw new Fail(502, 'database_unavailable');
  if (res.status < 500) throw new Fail(400, 'bad_request');
  throw new Fail(502, 'database_unavailable');
}

async function tokens(env: Env, grant: string, body: object): Promise<Tokens | null> {
  const res = await call(env, `/auth/v1/token?grant_type=${grant}`, { body });
  if (res.ok) {
    const t = (await res.json()) as { access_token: string; refresh_token: string };
    return { access: t.access_token, refresh: t.refresh_token };
  }
  await res.body?.cancel();
  if (res.status === 429) throw new Fail(429, 'slow_down');
  // 401 is a wrong or replaced key, not a wrong password
  if (res.status >= 500 || res.status === 401) throw new Fail(502, 'sign_in_unavailable');
  return null;
}
export const signIn = (env: Env, email: string, password: string) =>
  tokens(env, 'password', { email, password });
export const refresh = (env: Env, refresh_token: string) => tokens(env, 'refresh_token', { refresh_token });
/** False when the token has already expired. */
export const signOut = async (env: Env, token: string) => {
  const res = await call(env, '/auth/v1/logout?scope=local', { token });
  await res.body?.cancel();
  return res.status !== 401 && res.status !== 403;
};

const admin = async (env: Env, method: string, path: string, body?: object) => {
  const res = await call(env, `/auth/v1/admin/users${path}`, { method, key: env.SUPABASE_SECRET_KEY, body });
  if (res.ok) return (await res.json().catch(() => ({}))) as { id: string };
  const code = ((await res.json().catch(() => null)) as { error_code?: string } | null)?.error_code;
  if (code === 'weak_password') throw new Fail(400, 'short_password');
  if (code === 'email_exists' || code === 'user_already_exists') throw new Fail(409, 'login_taken');
  throw new Fail(502, 'accounts_unavailable');
};
export const createUser = (env: Env, email: string, password: string) =>
  admin(env, 'POST', '', { email, password, email_confirm: true });
export const setPassword = (env: Env, id: string, password: string) =>
  admin(env, 'PUT', `/${id}`, { password });
export const deleteUser = (env: Env, id: string) => admin(env, 'DELETE', `/${id}`);
