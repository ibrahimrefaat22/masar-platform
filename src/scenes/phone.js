/* The robot stands beside a big phone, and an example chat between a parent and the academy arrives on it. */
import { CALM, ease, makeRobot, mat, mesh, rbox, softLights, stage, THREE } from './kit.js';
import { blob, M } from './objects.js';

const W = 560,
  H = 1120,
  INK = '#0A0A0A',
  OLIVE = '#366313',
  GREEN = '#5E9E1A',
  PALE = '#DDE8D3',
  LINE = '#BBC3BE',
  LIME = '#C8F55A',
  PAPER = '#FDFDFC';
// who writes: `us` is the academy, `me` is the parent. Example texts, not real messages
const CHATS = [
  [
    { us: 1, card: 'sheet', ar: 'واجب الدرس', en: 'The homework' },
    { me: 1, card: 'done', ar: 'خلّصه وصوّرناه', en: 'Done, here is the photo' },
    {
      us: 1,
      card: 'grade',
      big: '9 / 10',
      ar: 'شغل حلو. راجع سؤال\u00a03.',
      en: 'Good work. Check question\u00a03.',
    },
  ],
  [
    { me: 1, ar: 'عمل إيه في امتحان الشابتر؟', en: 'How did the chapter exam go?' },
    { us: 1, card: 'ring', big: '17 / 20', ar: 'أحسن من اللي قبله', en: 'Better than the last one' },
    { me: 1, ar: 'شكرًا ليكم', en: 'Thank you' },
  ],
  [
    { me: 1, ar: 'محتاج يراجع إيه الأسبوع ده؟', en: 'What should we review this week?' },
    { us: 1, ar: 'هنسأل المهندس ونرد عليك', en: 'We will ask the instructor' },
    { us: 1, ar: 'المهندس بيقول: آخر درس بس', en: 'The instructor says: only the last lesson' },
  ],
];
const box = (p, x, y, w, h, r, c, edge) => {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  p.fillStyle = c;
  p.fill();
  if (edge) {
    p.strokeStyle = edge;
    p.lineWidth = 4;
    p.stroke();
  }
};
const tick = (p, x, y, s, c) => {
  p.beginPath();
  p.moveTo(x - s * 0.5, y);
  p.lineTo(x - s * 0.1, y + s * 0.4);
  p.lineTo(x + s * 0.55, y - s * 0.42);
  p.strokeStyle = c;
  p.lineWidth = s * 0.26;
  p.lineCap = p.lineJoin = 'round';
  p.stroke();
};
const sheet = (p, x, y, marked) => {
  p.save();
  p.translate(x, y);
  p.scale(0.86, 0.86);
  x = y = 0;
  box(p, x, y, 172, 172, 16, PAPER, INK);
  box(p, x + 20, y + 20, 84, 14, 7, INK);
  for (let i = 0; i < 3; i++) {
    box(p, x + 20, y + 54 + i * 38, 24, 24, 6, marked ? PALE : PAPER, marked ? OLIVE : LINE);
    if (marked) tick(p, x + 32, y + 66 + i * 38, 16, OLIVE);
    box(p, x + 58, y + 60 + i * 38, 92 - i * 14, 10, 5, INK);
  }
  p.restore();
};

export function mountPhone(host, { signal }) {
  const S = stage(host, { shadow: false, signal }),
    { scene, cam } = S,
    m = { x: 0, y: 0 };
  softLights(scene);
  addEventListener(
    'pointermove',
    (e) => {
      m.x = e.clientX / innerWidth - 0.5;
      m.y = e.clientY / innerHeight - 0.5;
    },
    { signal },
  );
  const phone = new THREE.Group();
  phone.position.set(0.75, 2.75, 0);
  scene.add(phone);
  mesh(rbox(2.66, 5.14, 0.26, 0.13), M.ink, 0, 0, 0, phone);
  mesh(rbox(0.06, 0.7, 0.12, 0.03), mat('#3A3A3A'), 1.34, 0.7, 0, phone);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const p = canvas.getContext('2d'),
    map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = S.r.capabilities.getMaxAnisotropy();
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 4.88), new THREE.MeshBasicMaterial({ map }));
  glass.position.z = 0.137;
  phone.add(glass);
  const floor = new THREE.Group();
  floor.position.set(0.75, 0, 0.1);
  blob(floor, 1.9);
  scene.add(floor);
  const under = new THREE.Group();
  under.position.set(-1.6, 0, 1);
  blob(under, 0.95);
  scene.add(under);
  const bot = makeRobot({ body: '#FFFFFF', accent: '#5E9E1A' });
  bot.scale.setScalar(1.36);
  bot.position.set(-1.6, 0, 1);
  scene.add(bot);
  const logo = new Image();
  logo.onload = () => {
    if (!signal.aborted) {
      draw();
      S.dirty = true;
    }
  };
  logo.src = '/logo.png';
  let chat = null,
    lang = 'ar',
    time = 9,
    spin = 0,
    came = 0,
    glad = 0;
  const lines = (text, width) => {
    const out = [''];
    for (const w of text.split(' ')) {
      const next = `${out.at(-1)} ${w}`.trim();
      if (p.measureText(next).width > width && out.at(-1)) out.push(w);
      else out[out.length - 1] = next;
    }
    return out;
  };
  const starts = (i) => 0.35 + i * 1.15;
  function draw() {
    const ar = lang === 'ar',
      font = (size, weight = 600) => {
        p.font = `${weight} ${size}px "Alexandria Variable",Tahoma,sans-serif`;
      };
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.clearRect(0, 0, W, H);
    p.save();
    p.beginPath();
    p.roundRect(0, 0, W, H, 44);
    p.clip();
    p.fillStyle = '#EFF1EC';
    p.fillRect(0, 0, W, H);
    p.fillStyle = PAPER;
    p.fillRect(0, 0, W, 150);
    p.fillStyle = LINE;
    p.fillRect(0, 148, W, 3);
    p.direction = ar ? 'rtl' : 'ltr';
    p.textAlign = 'start';
    p.textBaseline = 'alphabetic';
    const edge = ar ? W - 34 : 34;
    if (logo.naturalWidth) {
      const w = 128,
        h = (w * logo.naturalHeight) / logo.naturalWidth;
      p.drawImage(logo, ar ? W - 34 - w : 34, 74 - h / 2 + 8, w, h);
    }
    p.fillStyle = INK;
    font(32, 800);
    p.fillText(ar ? 'أكاديمية مسار' : 'Masar Academy', ar ? edge - 150 : edge + 150, 82);
    font(23, 400);
    p.fillStyle = '#4A4A4A';
    p.fillText(ar ? 'محادثة للتوضيح' : 'An example chat', ar ? edge - 150 : edge + 150, 118);
    // like a real chat: when the messages are longer than the screen, the first ones move up
    font(36);
    const rows = (chat ?? []).map((c, i) => {
      const text = lines(c[lang], 390),
        art = c.card === 'sheet' || c.card === 'done' ? 168 : c.card ? 128 : 0;
      return {
        c,
        text,
        art,
        k: Math.max(0, Math.min(1, (time - starts(i)) / 0.4)),
        w: Math.max(...text.map((l) => p.measureText(l).width), c.big ? 220 : art ? 148 : 0) + 56,
        h: 46 + art + text.length * 52,
      };
    });
    p.save();
    p.beginPath();
    p.rect(0, 151, W, H - 151 - 112);
    p.clip();
    let y = 174 - Math.max(0, rows.reduce((n, r) => n + (r.h + 18) * ease(r.k), 0) - (H - 174 - 118));
    rows.forEach(({ c, text, art, k, w, h }) => {
      if (!k) return;
      const right = !!c.me === !ar,
        x = right ? W - 28 - w : 28;
      const s = 0.6 + 0.4 * (1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2);
      p.save();
      p.globalAlpha = Math.min(1, k * 2);
      p.translate(right ? W - 28 : 28, y + h);
      p.scale(s, s);
      p.translate(-(right ? W - 28 : 28), -(y + h));
      box(
        p,
        x,
        y,
        w,
        h,
        [26, 26, right ? 6 : 26, right ? 26 : 6],
        c.me ? PALE : PAPER,
        c.me ? undefined : LINE,
      );
      const start = ar ? x + w - 28 : x + 28;
      if (c.card === 'sheet' || c.card === 'done')
        sheet(p, ar ? x + w - 28 - 148 : x + 28, y + 24, c.card === 'done');
      else if (c.big) {
        p.direction = 'ltr';
        p.textAlign = 'center';
        font(58, 800);
        p.fillStyle = OLIVE;
        const cx = ar ? x + w - 28 - 105 : x + 28 + 105;
        p.fillText(c.big, cx, y + 88);
        box(p, cx - 105, y + 110, 210, 14, 7, PALE);
        box(
          p,
          ar ? cx + 105 - 210 * (c.card === 'ring' ? 0.85 : 0.9) : cx - 105,
          y + 110,
          210 * (c.card === 'ring' ? 0.85 : 0.9),
          14,
          7,
          GREEN,
        );
        p.direction = ar ? 'rtl' : 'ltr';
        p.textAlign = 'start';
      }
      font(36);
      p.fillStyle = INK;
      text.forEach((l, n) => p.fillText(l, start, y + art + 56 + n * 52));
      p.restore();
      y += h + 18;
    });
    p.restore();
    box(p, 28, H - 100, W - 56, 66, 33, PAPER, LINE);
    p.beginPath();
    p.arc(ar ? 62 : W - 62, H - 67, 24, 0, 7);
    p.fillStyle = INK;
    p.fill();
    p.beginPath();
    const d = ar ? -1 : 1,
      bx = ar ? 62 : W - 62;
    p.moveTo(bx - 9 * d, H - 77);
    p.lineTo(bx + 11 * d, H - 67);
    p.lineTo(bx - 9 * d, H - 57);
    p.fillStyle = LIME;
    p.fill();
    p.restore();
    map.needsUpdate = true;
  }
  S.onsize = () => {
    cam.fov = 26;
    const d = Math.max(12.9, 12.4 / cam.aspect);
    S.at = [0, 2.9, d];
  };
  S.tick = (dt, t) => {
    const calm = CALM.matches,
      end = starts((chat?.length ?? 0) - 1) + 0.5;
    if (time < end) {
      time = Math.min(end, time + dt);
      draw();
      const n = chat.filter((_, i) => time > starts(i)).length;
      if (n > came) {
        came = n;
        glad = 1;
      }
    }
    spin = Math.max(0, spin - dt * 1.5);
    glad = Math.max(0, glad - dt * 1.6);
    phone.rotation.set(
      calm ? 0 : m.y * 0.1,
      -0.2 +
        (calm ? 0 : m.x * 0.3 + Math.sin(t * 0.7) * 0.03) +
        ease(1 - spin) * Math.PI * 2 * (spin > 0 ? 1 : 0),
      0,
    );
    phone.position.y = 2.75 + (calm ? 0 : Math.sin(t * 1.3) * 0.035) - Math.sin(glad * Math.PI) * 0.05;
    bot.rotation.y = 0.42;
    bot.head.rotation.set(calm ? 0 : -0.12 + m.y * 0.2, calm ? 0.3 : 0.42 + Math.sin(t * 0.6) * 0.1, 0);
    bot.position.y = calm ? 0 : Math.abs(Math.sin(glad * Math.PI)) * 0.2;
    bot.arms[1].rotation.z = 0.2 + (calm ? 0 : Math.sin(glad * Math.PI) * 1.9);
    bot.arms[0].rotation.z = -0.16;
    bot.eyes.forEach((e) => {
      e.scale.y = t % 3.7 < 0.12 && !calm ? 0.1 : 1;
    });
    cam.position.set(S.at[0] + (calm ? 0 : m.x * 0.5), S.at[1], S.at[2]);
    cam.lookAt(-0.2, 2.62, 0);
  };
  S.size();
  return {
    show(which, l) {
      const next = CHATS[which];
      const same = next === chat;
      if (same && l === lang) return;
      if (chat && !same && !CALM.matches) spin = 1;
      chat = next;
      lang = l;
      came = 0;
      time = CALM.matches || same ? 9 : 0;
      void document.fonts.ready.then(() => {
        if (!signal.aborted) {
          draw();
          S.dirty = true;
        }
      });
    },
  };
}
