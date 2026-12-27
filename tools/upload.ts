/**
 * Uploads a folder of teaching content through the site's own API, as the owner would by hand.
 *
 *   node tools/upload.ts FOLDER --catalog FILE [--to http://localhost:5180] [--login owner] [--limit 950] [--check]
 *
 * Run it again whenever files change: only new and changed files are sent. The catalogue gives every lesson its
 * titles and pictures. Homework, exams and reviews are found by file name. The password comes from MASAR_PASSWORD.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, globSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Page } from '@playwright/test';
import { SAMPLE_PASSWORD } from '../dev/sample-data.ts';
import { place, type Place } from '../shared/names.ts';

interface CatalogLesson {
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
  zip: string;
  first: number;
  count: number;
}
interface Catalog {
  courses: { id: string; folder: string; lessons: CatalogLesson[] }[];
}
interface Line {
  id: string;
  sort: string;
  form: string;
  term: number;
  unit: number;
  number: number;
  ar: string;
  en: string;
  files: Record<string, number>;
}
type Job = Place & {
  course: string;
  ar: string;
  en: string;
  hash: string;
  what: string;
  pictures?: { zip: string; first: number; count: number };
  pdf?: string;
};

const { values: option, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    catalog: { type: 'string' },
    to: { type: 'string', default: 'http://localhost:5180' },
    login: { type: 'string', default: 'owner' },
    limit: { type: 'string', default: '950' },
    check: { type: 'boolean', default: false },
  },
});
if (!positionals[0] || !option.catalog) {
  console.error('Use: node tools/upload.ts FOLDER --catalog FILE [--to ADDRESS] [--check]');
  process.exit(1);
}
const folder = resolve(positionals[0]),
  site = new URL(option.to).origin,
  local = /^http:\/\/localhost(:|$)/.test(site);
const catalog = JSON.parse(readFileSync(option.catalog, 'utf8')) as Catalog;
const byName = (a: string, b: string) =>
  basename(a).localeCompare(basename(b), 'en', { numeric: true, sensitivity: 'base' });
const sha = (...parts: (string | Buffer)[]) => {
  const h = createHash('sha256');
  for (const p of parts) h.update(p);
  return h.digest('hex').slice(0, 32);
};
const spot = (p: { sort: string; term: number; unit: number; number: number }) =>
  `${p.sort} ${p.term}/${p.unit}-${p.number}`;

// ---------- what is in the folder ----------
// a change here sends every slide again, for example after a change of quality
const PICTURES = 'webp95';
const jobs: Job[] = [],
  problems: string[] = [],
  strangers: string[] = [],
  zips = new Map<string, string>();
const zipHash = (zip: string) => {
  if (!zips.has(zip)) zips.set(zip, sha(readFileSync(join(folder, zip))));
  return zips.get(zip)!;
};
for (const course of catalog.courses) {
  for (const l of course.lessons) {
    if (!existsSync(join(folder, l.zip))) {
      problems.push(`no pictures for ${course.id} ${l.unit}-${l.number}: ${l.zip}`);
      continue;
    }
    jobs.push({
      course: course.id,
      sort: 'lesson',
      kind: 'slides',
      term: l.term,
      unit: l.unit,
      number: l.number,
      ar: l.ar,
      en: l.en,
      hash: sha(zipHash(l.zip), `${l.first}+${l.count}`, PICTURES),
      what: l.zip,
      pictures: l,
    });
  }
  const taken = new Map<string, string>();
  for (const path of globSync(`${course.folder}/**/*.pdf`, { cwd: folder }).sort()) {
    const term = Number(/\/term (\d)\//.exec(path)?.[1]),
      found = place(basename(path), term),
      lesson =
        found?.sort === 'lesson'
          ? course.lessons.find((l) => l.term === term && l.unit === found.unit && l.number === found.number)
          : undefined;
    if (!found || (found.sort === 'lesson' && !lesson)) {
      strangers.push(path);
      continue;
    }
    const key = spot(found) + found.kind,
      other = taken.get(key);
    if (other) {
      problems.push(`two files for one place, none sent: ${path} and ${other}`);
      jobs.splice(jobs.findIndex((j) => j.pdf === other) >>> 0, 1);
      continue;
    }
    taken.set(key, path);
    jobs.push({
      ...found,
      course: course.id,
      ar: lesson?.ar ?? found.ar,
      en: lesson?.en ?? found.en,
      hash: sha(readFileSync(join(folder, path))),
      what: path,
      pdf: path,
    });
  }
}
const tally = new Map<string, number>();
for (const j of jobs) tally.set(`${j.course} ${j.kind}`, (tally.get(`${j.course} ${j.kind}`) ?? 0) + 1);
console.log([...tally].map(([k, n]) => `${k}: ${n}`).join('\n'));
if (strangers.length) console.log(`\nNot recognised, not sent:\n  ${strangers.join('\n  ')}`);
if (problems.length) console.log(`\nNeeds a look:\n  ${problems.join('\n  ')}`);
if (option.check) process.exit(problems.length ? 1 : 0);

// ---------- the site ----------
const cookies = new Map<string, string>();
async function call<T>(method: string, path: string, body?: object | Uint8Array): Promise<T> {
  const res = await fetch(`${site}/api/${path}`, {
    method,
    headers: { origin: site, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; ') },
    body: body instanceof Uint8Array ? (body as Uint8Array<ArrayBuffer>) : body && JSON.stringify(body),
  });
  for (const c of res.headers.getSetCookie()) {
    const [pair] = c.split(';'),
      at = pair!.indexOf('=');
    cookies.set(pair!.slice(0, at), pair!.slice(at + 1));
  }
  const data = (await res.json().catch(() => null)) as T & { error?: string };
  if (!res.ok) throw new Error(`${path}: ${data?.error ?? res.status}`);
  return data;
}
const password = process.env.MASAR_PASSWORD ?? (local ? SAMPLE_PASSWORD : '');
if (!password) {
  console.error('Set MASAR_PASSWORD to the password of the account.');
  process.exit(1);
}
await call('POST', 'sign-in', { login: option.login, password });
const lines = new Map<string, Line>();
const read = async () => {
  for (const c of await call<{ id: string; lessons: Line[] }[]>('GET', 'library'))
    for (const l of c.lessons) lines.set(`${c.id} ${spot(l)}`, l);
};
await read();

// what was sent before, for each address
const memoryFile = join(dirname(resolve(option.catalog)), 'uploaded.json');
const memory = (existsSync(memoryFile) ? JSON.parse(readFileSync(memoryFile, 'utf8')) : {}) as Record<
  string,
  Record<string, string>
>;
const sent = (memory[site] ??= {}),
  remember = () => writeFileSync(memoryFile, JSON.stringify(memory, null, 1));
// Cloudflare counts a day from midnight UTC, and so does this
const today = new Date().toISOString().slice(0, 10),
  before = sent['(files today)']?.split(' ') ?? [];
let files = before[0] === today ? Number(before[1]) : 0;
const already = files;
const id = (j: Job) => `${j.course} ${spot(j)} ${j.kind}`;
const todo = jobs.filter((j) => {
  const line = lines.get(`${j.course} ${spot(j)}`),
    have = line?.files[j.kind];
  return !have || sent[id(j)] !== `${line!.id} ${j.hash}`;
});
console.log(`\n${jobs.length - todo.length} already there, ${todo.length} to send to ${site}`);

// pictures are made smaller by the same code the site uses
const browser = todo.some((j) => j.pictures) ? await chromium.launch({ channel: 'chrome' }) : null;
const shrinker =
  browser &&
  stripTypeScriptTypes(readFileSync(new URL('../src/staff/pictures.ts', import.meta.url), 'utf8')).replaceAll(
    'export ',
    '',
  ) + ';window.shrink=shrink;';
const pages: Page[] = [];
if (browser)
  for (let i = 0; i < 4; i++) {
    const p = await browser.newPage();
    await p.addScriptTag({ content: shrinker! });
    pages.push(p);
  }
const small = async (page: Page, file: string) =>
  Buffer.from(
    await page.evaluate(async (data) => {
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const out = await (window as unknown as { shrink(f: File): Promise<Blob> }).shrink(
        new File([bytes], 'slide.png', { type: 'image/png' }),
      );
      return new Promise<string>((done) => {
        const r = new FileReader();
        r.onload = () => done((r.result as string).split(',')[1]!);
        r.readAsDataURL(out);
      });
    }, readFileSync(file).toString('base64')),
    'base64',
  );

const work = mkdtempSync(join(tmpdir(), 'masar-')),
  open = new Map<string, string[]>();
const unpack = (zip: string) => {
  if (!open.has(zip)) {
    const into = join(work, String(open.size));
    execFileSync('unzip', ['-qo', join(folder, zip), '-d', into]);
    open.set(
      zip,
      (readdirSync(into, { recursive: true }) as string[])
        .filter(
          (f) => /\.(png|jpe?g|webp)$/i.test(f) && !f.includes('__MACOSX') && !basename(f).startsWith('.'),
        )
        .sort(byName)
        .map((f) => join(into, f)),
    );
  }
  return open.get(zip)!;
};

let bytes = 0,
  failed = 0,
  waiting = 0;
try {
  for (const job of todo) {
    const cost = job.pictures?.count ?? 1;
    if (files + cost > Number(option.limit)) {
      waiting++;
      continue;
    }
    try {
      const at = `${job.course} ${spot(job)}`;
      let line = lines.get(at);
      // titles are filled in once. What a person wrote on the site stays
      if (!line || (!line.ar && !line.en && (job.ar || job.en))) {
        await call('POST', 'lesson/save', {
          course: job.course,
          sort: job.sort,
          term: job.term,
          unit: job.unit,
          number: job.number,
          title_ar: job.ar,
          title_en: job.en,
          form: line?.form ?? '',
        });
        await read();
        line = lines.get(at)!;
      }
      let data: Uint8Array[];
      if (job.pictures) {
        const { first, count } = job.pictures,
          list = unpack(job.pictures.zip).slice(first - 1, first - 1 + count);
        if (list.length !== count) throw new Error(`expected ${count} pictures, found ${list.length}`);
        data = [];
        const queue = list.map((f, i) => [f, i] as const);
        await Promise.all(
          pages.map(async (p) => {
            for (let n = queue.shift(); n; n = queue.shift()) data[n[1]] = await small(p, n[0]);
          }),
        );
      } else data = [readFileSync(join(folder, job.pdf!))];
      const stored: object[] = [];
      for (const d of data) {
        stored.push(await call('PUT', `file?course=${job.course}`, d));
        files++;
        sent['(files today)'] = `${today} ${files}`;
        bytes += d.byteLength;
      }
      await call('POST', 'versions/add', {
        course: job.course,
        lesson: line.id,
        kind: job.kind,
        files: stored,
      });
      sent[id(job)] = `${line.id} ${job.hash}`;
      remember();
    } catch (e) {
      failed++;
      remember();
      console.log(`  failed: ${id(job)}: ${(e as Error).message}`);
      // nothing more will be accepted today
      if ((e as Error).message.endsWith('storage_limit')) break;
    }
  }
} finally {
  await browser?.close();
  rmSync(work, { recursive: true, force: true });
}
console.log(
  `Sent ${files - already} files, ${(bytes / 1048576).toFixed(1)} MB.${waiting ? ` ${waiting} items wait for tomorrow: the daily limit is ${option.limit} files.` : ''}`,
);
process.exit(failed || problems.length ? 1 : 0);
