import { Fail, type Env } from './env.ts';
import { refresh, rpc, signOut, type Tokens } from './supabase.ts';

const ACCESS = '__Host-masar-a',
  REFRESH = '__Host-masar-r',
  MONTH = 60 * 60 * 24 * 30;
const cookie = (name: string, value: string, age: number) =>
  `${name}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;

/** The signed-in person for one request. Renews an expired session once, and remembers the cookies to send back. */
export class Session {
  private env: Env;
  private now: Partial<Tokens>;
  private renewal?: Promise<boolean>;
  readonly cookies: string[] = [];

  constructor(env: Env, request: Request) {
    this.env = env;
    const jar = new Map(
      (request.headers.get('cookie') ?? '')
        .split(/;\s*/)
        .map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]),
    );
    this.now = { access: jar.get(ACCESS), refresh: jar.get(REFRESH) };
  }

  get token() {
    return this.now.access;
  }

  start(t: Tokens) {
    this.now = t;
    this.cookies.push(cookie(ACCESS, t.access, MONTH), cookie(REFRESH, t.refresh, MONTH));
  }
  end() {
    this.now = {};
    this.cookies.push(cookie(ACCESS, '', 0), cookie(REFRESH, '', 0));
  }

  /** Ends the session on the server too. An access token that has expired cannot do that, so it is renewed first. */
  async signOut() {
    const { access } = this.now;
    try {
      if (access && !(await signOut(this.env, access)) && (await this.renew()))
        await signOut(this.env, this.now.access!);
    } finally {
      this.cookies.length = 0;
      this.end();
    }
  }

  private renew() {
    return (this.renewal ??= (async () => {
      const next = this.now.refresh ? await refresh(this.env, this.now.refresh) : null;
      if (next) this.start(next);
      return !!next;
    })());
  }

  async rpc<T>(fn: string, args: object = {}): Promise<T> {
    if (!this.now.access) throw new Fail(401, 'signed_out');
    try {
      return await rpc<T>(this.env, fn, args, this.now.access);
    } catch (e) {
      if (!(e instanceof Fail && e.message === 'expired')) throw e;
      if (!(await this.renew())) {
        this.end();
        throw new Fail(401, 'signed_out');
      }
      return rpc<T>(this.env, fn, args, this.now.access);
    }
  }
}
