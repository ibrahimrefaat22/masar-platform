/**
 * `npm run dev` serves the source with live reload. With --built it serves dist/ the way Cloudflare does.
 * With --library FOLDER the content stays in that folder between runs, in place of the samples.
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { libraryWorker, localWorker } from './local-worker.ts';
import { addSamples, SAMPLE_PASSWORD } from './sample-data.ts';

const PORT = Number(process.env.PORT ?? 5180),
  DIST = new URL('../dist/', import.meta.url).pathname.replace(/%20/g, ' ').replace(/%26/g, '&');
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};
const at = process.argv.indexOf('--library'),
  library = at > 0 ? resolve(process.argv[at + 1]!) : null;
if (library) {
  // two programs on one database would damage it
  const lock = join(library, 'in-use'),
    other = existsSync(lock) ? Number(readFileSync(lock, 'utf8')) : 0;
  const alive = (pid: number) => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  if (other && alive(other)) {
    console.error(`This library is already open (process ${other}).`);
    process.exit(1);
  }
  mkdirSync(library, { recursive: true });
  writeFileSync(lock, String(process.pid));
  const close = () => {
    void local.db.close().finally(() => {
      rmSync(lock, { force: true });
      process.exit(0);
    });
  };
  process.on('SIGINT', close);
  process.on('SIGTERM', close);
}
const local = library ? await libraryWorker(library) : await localWorker();
if (!(await local.db.query('select 1 from app.staff')).rows.length) await addSamples(local, !library);

async function worker(req: IncomingMessage, res: ServerResponse) {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  const out = await local.fetch(
    new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method,
      headers,
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    }),
  );
  const cookies = out.headers.getSetCookie();
  out.headers.delete('set-cookie');
  res.writeHead(out.status, {
    ...Object.fromEntries(out.headers),
    ...(cookies.length && { 'set-cookie': cookies }),
  });
  if (out.body) await pipeline(Readable.fromWeb(out.body as never), res).catch(() => {});
  else res.end();
}
const forWorker = (url = '') => url.startsWith('/api/') || url.startsWith('/media/');

if (process.argv.includes('--built')) {
  const rules: [string, [string, string][]][] = [];
  for (const line of readFileSync(join(DIST, '_headers'), 'utf8').split('\n'))
    if (/^\S/.test(line)) rules.push([line.trim(), []]);
    else if (line.trim()) {
      const at = line.indexOf(':');
      rules.at(-1)![1].push([line.slice(0, at).trim(), line.slice(at + 1).trim()]);
    }
  createServer((req, res) => {
    if (forWorker(req.url)) return void worker(req, res);
    let path: string;
    try {
      path = decodeURIComponent(new URL(req.url!, 'http://x').pathname);
    } catch {
      return void res.writeHead(400).end();
    }
    let file = join(DIST, normalize(path));
    if (!file.startsWith(DIST) || !existsSync(file) || statSync(file).isDirectory())
      file = join(DIST, 'index.html');
    for (const [rule, list] of rules)
      if (path.startsWith(rule.replace('*', ''))) for (const [k, v] of list) res.setHeader(k, v);
    res.setHeader('content-type', TYPES[extname(file)] ?? 'application/octet-stream');
    if (!path.startsWith('/assets/')) res.setHeader('cache-control', 'public, max-age=0, must-revalidate');
    createReadStream(file).pipe(res);
  }).listen(PORT, '127.0.0.1');
} else {
  const { createServer: vite } = await import('vite');
  const server = await vite({
    server: { host: '127.0.0.1', port: PORT, strictPort: true },
    plugins: [
      {
        name: 'worker',
        configureServer: (s) => {
          s.middlewares.use((req, res, next) => {
            if (forWorker(req.url)) void worker(req, res);
            else next();
          });
        },
      },
    ],
  });
  await server.listen();
}
console.log(
  `http://localhost:${PORT}  sample accounts: owner, supervisor, instructor, stopped. Password: ${SAMPLE_PASSWORD}`,
);
