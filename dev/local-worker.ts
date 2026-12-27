/** Runs the worker in Node with local stand-ins for Supabase and KV. */
import { join } from 'node:path';
import worker from '../worker/index.ts';
import type { Env } from '../worker/env.ts';
import { loginToEmail } from '../shared/login.ts';
import { openDb } from './local-db.ts';
import {
  diskFiles,
  LOCAL_URL,
  localSupabase,
  memoryFiles,
  PUBLIC_KEY,
  SECRET_KEY,
} from './local-supabase.ts';

export const localWorker = () => run(undefined, memoryFiles());
/** Data and files stay in `folder`. Only one program may use it at a time. */
export const libraryWorker = (folder: string) => run(join(folder, 'db'), diskFiles(join(folder, 'files')));

async function run<F extends Env['FILES']>(data: string | undefined, files: F) {
  const db = await openDb(data),
    supabase = localSupabase(db);
  const env: Env = {
    SUPABASE_URL: LOCAL_URL,
    SUPABASE_KEY: PUBLIC_KEY,
    SUPABASE_SECRET_KEY: SECRET_KEY,
    FILES: files,
  };
  const realFetch = globalThis.fetch;
  globalThis.fetch = (input, init) => {
    const request = new Request(input, init);
    return request.url.startsWith(LOCAL_URL) ? supabase.handle(request) : realFetch(request);
  };
  const jobs: Promise<unknown>[] = [];
  const ctx = { waitUntil: (p: Promise<unknown>) => void jobs.push(p) };
  return {
    db,
    supabase,
    files,
    env,
    fetch: (request: Request) => worker.fetch(request, env, ctx),
    daily: async () => {
      worker.scheduled(null, env, ctx);
      await Promise.all(jobs);
    },
    settled: () => Promise.all(jobs),
    addOwner: async (login: string, password: string, name: string) => {
      const id = await supabase.addUser(loginToEmail(login), password);
      await db.query(`insert into app.staff (id, login, name, role) values ($1, $2, $3, 'owner')`, [
        id,
        login,
        name,
      ]);
    },
  };
}
