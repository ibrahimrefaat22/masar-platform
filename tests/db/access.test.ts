import { randomUUID } from 'node:crypto';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, test } from 'vitest';
import { callAs, openDb } from '../../dev/local-db.ts';

let db: PGlite;
const id: Record<string, string> = {};
const as = <T = any>(who: string | null, fn: string, args = {}) => callAs<T>(db, who && id[who]!, fn, args);
const image = () => ({ id: randomUUID(), type: 'image/webp', size: 10 });
const pdf = () => ({ id: randomUUID(), type: 'application/pdf', size: 10 });
const denied = (p: Promise<unknown>, code = 'PT403') => expect(p).rejects.toMatchObject({ code });

beforeAll(async () => {
  db = await openDb();
  for (const who of ['owner', 'supervisor', 'instructor', 'stopped', 'stranger']) {
    const { rows } = await db.query<{ id: string }>(
      `insert into auth.users (email, secret) values ($1, 'x') returning id`,
      [`${who}@test.invalid`],
    );
    id[who] = rows[0]!.id;
  }
  await db.query(
    `insert into app.staff (id, login, name, role) values ($1, 'owner', 'Sample owner', 'owner')`,
    [id.owner],
  );
  for (const c of ['bac-one', 'bac-two'])
    await as('owner', 'save_course', { course: { id: c, type: 'bac', name_ar: c, name_en: c } });
  const add = (who: string, role: string, edits: string[] = []) =>
    as('owner', 'save_staff', {
      person: id[who],
      login: who,
      name: `Sample ${who}`,
      role,
      active: true,
      edits,
    });
  await add('supervisor', 'supervisor', ['bac-one']);
  await add('instructor', 'instructor');
  await add('stopped', 'instructor');
  for (const c of ['bac-one', 'bac-two']) {
    id[c] = await as('owner', 'save_lesson', {
      course: c,
      sort: 'lesson',
      term: 1,
      unit: 1,
      number: 1,
      title_ar: '',
      title_en: '',
      form: '',
    });
    const files = [image(), image()];
    id[`${c}-slide`] = files[0]!.id;
    await as('owner', 'add_version', { course: c, lesson: id[c], kind: 'slides', files });
    const answers = pdf();
    id[`${c}-answers`] = answers.id;
    await as('owner', 'add_version', {
      course: c,
      lesson: id[c],
      kind: 'homework_answers',
      files: [answers],
    });
  }
  await as('owner', 'save_staff', {
    person: id.stopped,
    login: 'stopped',
    name: 'Sample stopped',
    role: 'instructor',
    active: false,
    edits: [],
  });
});

describe('protected content', () => {
  test.each([null, 'stranger', 'stopped'])('%s cannot see lessons or open files', async (who) => {
    for (const [fn, args] of [
      ['library', {}],
      ['lesson', { lesson: id['bac-one'] }],
      ['present', { lesson: id['bac-one'] }],
    ] as const)
      await expect(as(who, fn, args)).rejects.toThrow();
    expect(await as(who, 'open_page', { page: id['bac-one-slide'] })).toBeNull();
    expect(await as(who, 'open_page', { page: id['bac-one-answers'] })).toBeNull();
  });

  test('a stopped account loses access on its next request, and gets it back', async () => {
    const set = (active: boolean) =>
      as('owner', 'save_staff', {
        person: id.instructor,
        login: 'instructor',
        name: 'Sample instructor',
        role: 'instructor',
        active,
        edits: [],
      });
    expect(await as('instructor', 'me')).toMatchObject({ role: 'instructor' });
    await set(false);
    expect(await as('instructor', 'me')).toBeNull();
    expect(await as('instructor', 'open_page', { page: id['bac-one-slide'] })).toBeNull();
    await denied(as('instructor', 'library'), 'PT401');
    await set(true);
    expect(await as('instructor', 'open_page', { page: id['bac-one-slide'] })).toMatchObject({
      kind: 'slides',
      public: false,
    });
  });

  test('instructors see every course', async () =>
    expect((await as('instructor', 'library')).map((c: any) => c.id)).toEqual(['bac-one', 'bac-two']));

  test('the presenting screen never receives answer keys', async () => {
    const shown = JSON.stringify(await as('instructor', 'present', { lesson: id['bac-one'] }));
    expect(shown).toContain(id['bac-one-slide']);
    expect(shown).not.toContain(id['bac-one-answers']);
    expect(shown).not.toMatch(/answer|homework|exam/);
  });

  test('tables and helpers cannot be reached directly', async () => {
    for (const role of ['anon', 'authenticated'])
      for (const sql of [
        'select * from app.staff',
        'select * from app.pages',
        'select app.current_role()',
        `insert into app.course_editors values (gen_random_uuid(), 'bac-one')`,
      ])
        await expect(
          db.transaction(async (tx) => {
            await tx.exec(`set local role ${role}`);
            await tx.query(sql);
          }),
        ).rejects.toThrow(/permission denied/);
  });

  test('visitors can call exactly two functions', async () => {
    const { rows } = await db.query<{ f: string }>(
      `select p.proname as f from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in ('public', 'app') and has_function_privilege('anon', p.oid, 'execute') order by 1`,
    );
    expect(rows.map((r) => r.f)).toEqual(['open_page', 'site_courses']);
  });
});

describe('changing content', () => {
  const upload = (who: string, course: string, files: object[] = [image()], kind = 'slides') =>
    as(who, 'add_version', { course, lesson: id[course], kind, files });

  test('a supervisor changes assigned courses only', async () => {
    expect(await as('supervisor', 'may_edit', { course: 'bac-one' })).toBe(true);
    expect(await as('supervisor', 'may_edit', { course: 'bac-two' })).toBe(false);
    await denied(upload('supervisor', 'bac-two'));
    await denied(
      as('supervisor', 'save_lesson', {
        course: 'bac-two',
        sort: 'lesson',
        term: 1,
        unit: 1,
        number: 2,
        title_ar: '',
        title_en: '',
        form: '',
      }),
    );
    const [other] = await as('owner', 'versions', {
      course: 'bac-two',
      lesson: id['bac-two'],
      kind: 'slides',
    });
    await denied(as('supervisor', 'restore_version', { version: other.id }));
  });

  test('a lesson of another course cannot be reached through an assigned one', () =>
    denied(
      as('supervisor', 'add_version', {
        course: 'bac-one',
        lesson: id['bac-two'],
        kind: 'slides',
        files: [image()],
      }),
      'PT404',
    ));

  test('only the owner changes the pictures every visitor sees', async () => {
    const add = (who: string) =>
      as(who, 'add_version', { course: 'bac-one', lesson: null, kind: 'preview', files: [image()] });
    await denied(add('supervisor'));
    await add('owner');
    await add('owner');
    const [, old] = await as('owner', 'versions', { course: 'bac-one', lesson: null, kind: 'preview' });
    await denied(as('supervisor', 'restore_version', { version: old.id }));
    await as('owner', 'restore_version', { version: old.id });
  });

  test('instructors change nothing', async () => {
    await denied(upload('instructor', 'bac-one'));
    for (const [fn, args] of [
      ['staff_list', {}],
      ['owner_courses', {}],
      ['save_course', { course: { id: 'x1', type: 'bac', name_ar: 'x', name_en: 'x' } }],
    ] as const)
      await denied(as('instructor', fn, args));
  });

  test('replacing keeps the last three versions, and an old one can be restored', async () => {
    const seen: string[] = [id['bac-one-slide']!];
    let removed: string[] = [];
    for (let i = 0; i < 3; i++) {
      const f = image();
      seen.push(f.id);
      ({ removed } = await upload('supervisor', 'bac-one', [f]));
    }
    expect(removed).toContain(seen[0]);
    const list = await as('supervisor', 'versions', {
      course: 'bac-one',
      lesson: id['bac-one'],
      kind: 'slides',
    });
    expect(list.map((v: any) => [v.number, v.current])).toEqual([
      [4, true],
      [3, false],
      [2, false],
    ]);
    expect(await as('instructor', 'open_page', { page: seen[1] })).toBeNull();
    expect(await as('supervisor', 'open_page', { page: seen[1] })).not.toBeNull();
    await as('supervisor', 'restore_version', { version: list[2].id });
    expect(
      (await as('instructor', 'present', { lesson: id['bac-one'] })).slides.map((s: any) => s.id),
    ).toEqual([seen[1]]);
  });

  test('an upload never removes the version that was in use until then', async () => {
    const list = () =>
      as('supervisor', 'versions', { course: 'bac-one', lesson: id['bac-one'], kind: 'slides' });
    const old = (await list()).at(-1);
    await as('supervisor', 'restore_version', { version: old.id });
    await upload('supervisor', 'bac-one', [image()]);
    expect((await list()).map((v: any) => v.number)).toContain(old.number);
  });
  test('slides are pictures and papers are PDF', async () => {
    await denied(upload('owner', 'bac-two', [pdf()]), 'PT400');
    await denied(upload('owner', 'bac-two', [image()], 'exam'), 'PT400');
    await denied(upload('owner', 'bac-two', []), 'PT400');
  });
});

describe('public courses', () => {
  const course = {
    id: 'sample',
    type: 'prog',
    name_ar: 'أ',
    name_en: 'A',
    age_from: 6,
    age_to: 10,
    price_month: 1,
    price_session: 1,
  };

  test('a course cannot be published without its ages and prices', async () => {
    for (const missing of ['age_from', 'age_to', 'price_month', 'price_session'])
      await denied(
        as('owner', 'save_course', { course: { ...course, [missing]: null, published: true } }),
        'PT400',
      );
  });

  test('preview slides are open only while the course is published', async () => {
    await as('owner', 'save_course', { course });
    const f = image();
    await as('owner', 'add_version', { course: 'sample', lesson: null, kind: 'preview', files: [f] });
    expect(await as(null, 'open_page', { page: f.id })).toBeNull();
    expect(await as(null, 'site_courses')).toEqual([]);
    await as('owner', 'save_course', { course: { ...course, published: true } });
    expect(await as(null, 'open_page', { page: f.id })).toMatchObject({ public: true });
    expect(await as(null, 'site_courses')).toMatchObject([
      { id: 'sample', from: 6, to: 10, preview: [f.id] },
    ]);
  });
});

describe('accounts', () => {
  test('only the owner manages staff', async () => {
    for (const who of ['supervisor', 'instructor'])
      await denied(
        as(who, 'save_staff', {
          person: id[who],
          login: who,
          name: 'Sample name',
          role: 'owner',
          active: true,
          edits: [],
        }),
      );
  });
  test('the owner cannot lock themself out', () =>
    denied(
      as('owner', 'save_staff', {
        person: id.owner,
        login: 'owner',
        name: 'Sample owner',
        role: 'owner',
        active: false,
        edits: [],
      }),
      'PT400',
    ));
  test('two people cannot share a sign-in name', () =>
    denied(
      as('owner', 'save_staff', {
        person: id.stranger,
        login: 'instructor',
        name: 'Sample person',
        role: 'instructor',
        active: true,
        edits: [],
      }),
      'PT409',
    ));
});

describe('papers for a whole unit', () => {
  const row = (sort: string, extra = {}) =>
    as<string>('supervisor', 'save_lesson', {
      course: 'bac-one',
      sort,
      term: 1,
      unit: 1,
      number: 1,
      title_ar: '',
      title_en: '',
      form: '',
      ...extra,
    });

  test('a unit exam sits beside lesson 1 of the same unit, and takes exam files only', async () => {
    const exam = await row('exam');
    expect(exam).not.toBe(id['bac-one']);
    await as('supervisor', 'add_version', {
      course: 'bac-one',
      lesson: exam,
      kind: 'online_exam_answers',
      files: [pdf()],
    });
    await expect(
      as('supervisor', 'add_version', { course: 'bac-one', lesson: exam, kind: 'slides', files: [image()] }),
    ).rejects.toMatchObject({ message: 'wrong_kind' });
    await expect(
      as('supervisor', 'add_version', {
        course: 'bac-one',
        lesson: id['bac-one'],
        kind: 'review',
        files: [pdf()],
      }),
    ).rejects.toMatchObject({ message: 'wrong_kind' });
    const lines = (await as('instructor', 'library'))[0].lessons;
    expect(lines.find((l: any) => l.id === exam)).toMatchObject({
      sort: 'exam',
      files: { online_exam_answers: 1 },
    });
  });

  test('only a Google Form link is accepted for the online exam', async () => {
    await row('exam', { form: 'https://forms.gle/abc123' });
    for (const form of [
      'https://example.com/forms/',
      'javascript:alert(1)',
      'https://forms.gle.example.com/x',
      'http://forms.gle/x',
    ])
      await expect(row('exam', { form })).rejects.toMatchObject({ message: 'lesson_incomplete' });
    expect((await as('instructor', 'library'))[0].lessons.find((l: any) => l.sort === 'exam').form).toBe(
      'https://forms.gle/abc123',
    );
  });
});
