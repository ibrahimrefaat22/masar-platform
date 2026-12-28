import { useRef, useState } from 'react';
import { useLanguage } from '../i18n.tsx';
import { Icon } from '../parts.tsx';
import { useScene } from '../scene.ts';
import type { Board, Command } from '../scenes/board.js';

const NAMES: Record<Command, [string, string]> = {
  f: ['قدّام', 'Forward'],
  r: ['لف يمين', 'Turn right'],
  l: ['لف شمال', 'Turn left'],
};
const MESSAGES = {
  start: ['البرنامج ناقص أمر. شغّله وشوف هيقف فين.', 'One command is missing. Run it and see where it stops.'],
  stop: ['وقف قبل العلم. زوّد أمر وشغّله تاني.', 'It stopped before the flag. Add a command and run it again.'],
  bump: [
    'خبط! دوس على الأمر الغلط يتشال، وجرّب تاني.',
    'Bump! Tap the wrong command to remove it, then try again.',
  ],
  win: ['وصل! إنت لسه كاتب أول برنامج.', 'It made it! You just wrote a program.'],
  empty: ['ضيف أول أمر من الزراير.', 'Add the first command with the buttons.'],
  full: ['12 أمر كفاية، جرّب بيهم.', 'Twelve commands are enough. Try with those.'],
} satisfies Record<string, [string, string]>;

/** The visitor writes a small program and drives the robot to the flag. */
export function Game() {
  const { t } = useLanguage(),
    box = useRef<HTMLDivElement>(null),
    list = useRef<HTMLDivElement>(null),
    note = useRef<HTMLParagraphElement>(null);
  const [program, setProgram] = useState<Command[]>(['f', 'f', 'r', 'f', 'f', 'l', 'f']),
    [now, setNow] = useState<number | null>(null),
    [message, setMessage] = useState<keyof typeof MESSAGES | null>('start');
  const [host, board] = useScene<Board>(async (el, signal) => {
    const { mountBoard } = await import('../scenes/board.js');
    signal.throwIfAborted();
    return mountBoard(el, { signal });
  });
  const busy = now !== null;
  const run = async () => {
    if (busy) return;
    if (!program.length) return setMessage('empty');
    setNow(-1);
    setMessage(null);
    if (innerWidth < 861)
      box.current?.scrollIntoView({
        block: 'center',
        behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    // pressed before the robot has arrived: it starts as soon as it is here
    for (let i = 0; i < 80 && !board.current; i++) await new Promise((done) => setTimeout(done, 100));
    const end = await board.current?.run(program, setNow);
    setNow(null);
    setMessage(end ?? 'start');
    if (innerWidth < 861) requestAnimationFrame(() => note.current?.scrollIntoView({ block: 'nearest' }));
  };
  const add = (k: Command) => {
    if (program.length >= 12) setMessage('full');
    else {
      setProgram([...program, k]);
      setMessage(null);
    }
  };
  const remove = (i: number) => {
    if (busy) return;
    setProgram(program.filter((_, j) => j !== i));
    setMessage(null);
    // the pressed button is gone: the keyboard goes on from the one in its place
    requestAnimationFrame(() => {
      const left = list.current?.querySelectorAll('button');
      (left?.[Math.min(i, left.length - 1)] ?? document.getElementById('go'))?.focus({ preventScroll: true });
    });
  };
  return (
    <section id="play">
      <div className="wrap play">
        <div className="copy">
          <h2>{t('دورك: وصّل الروبوت للعلم', 'Your turn: get the robot to the flag')}</h2>
          <p>
            {t(
              'رتّب الأوامر وشغّلها. هي دي البرمجة.',
              'Put the commands in order and run them. That is programming.',
            )}
          </p>
        </div>
        <div className="board" ref={box}>
          <div className="gl" ref={host} />
        </div>
        <div className="code">
          <div id="prog" ref={list}>
            {program.map((k, i) => (
              <button
                key={i}
                type="button"
                className={`${k === 'f' ? '' : 't'}${i === now ? ' now' : ''}`}
                aria-label={`${t('شيل', 'Remove')} ${t(...NAMES[k])}`}
                onClick={() => remove(i)}
              >
                <Icon name={k} />
                {t(...NAMES[k])}
              </button>
            ))}
          </div>
          <div className="add">
            {(Object.keys(NAMES) as Command[]).map((k) => (
              <button key={k} type="button" disabled={busy} onClick={() => add(k)}>
                <Icon name={k} />
                {t(...NAMES[k])}
              </button>
            ))}
          </div>
          <div className="run">
            {/* stays focused while the robot moves */}
            <button type="button" id="go" aria-disabled={busy} onClick={run}>
              {t('شغّل', 'Run')}
            </button>
            <button
              type="button"
              id="reset"
              disabled={busy}
              onClick={() => {
                setProgram([]);
                setMessage('empty');
              }}
            >
              {t('امسح', 'Clear')}
            </button>
          </div>
          <p id="msg" role="status" ref={note}>
            {message && t(...(MESSAGES[message] as [string, string]))}
          </p>
        </div>
      </div>
    </section>
  );
}
