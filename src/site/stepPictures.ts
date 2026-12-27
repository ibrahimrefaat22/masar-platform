/** The four pictures on the board of "how a session works". Drawn here without words, so they fit both languages. */
const INK = '#0A0A0A',
  OLIVE = '#366313',
  GREEN = '#5E9E1A',
  PALE = '#DDE8D3',
  STONE = '#EFF1EC',
  LINE = '#BBC3BE',
  LIME = '#C8F55A',
  W = 1280,
  H = 720;
type Pen = CanvasRenderingContext2D;
const box = (p: Pen, x: number, y: number, w: number, h: number, r: number, color: string, edge?: string) => {
  p.beginPath();
  p.roundRect(x, y, w, h, r);
  p.fillStyle = color;
  p.fill();
  if (edge) {
    p.strokeStyle = edge;
    p.lineWidth = 4;
    p.stroke();
  }
};
const dot = (p: Pen, x: number, y: number, r: number, color: string, edge?: string) => {
  p.beginPath();
  p.arc(x, y, r, 0, 7);
  p.fillStyle = color;
  p.fill();
  if (edge) {
    p.strokeStyle = edge;
    p.lineWidth = 6;
    p.stroke();
  }
};
const line = (p: Pen, color: string, width: number, ...points: [number, number][]) => {
  p.beginPath();
  points.forEach(([x, y]) => p.lineTo(x, y));
  p.strokeStyle = color;
  p.lineWidth = width;
  p.lineCap = p.lineJoin = 'round';
  p.stroke();
};
const tick = (p: Pen, x: number, y: number, s: number, color: string) =>
  line(p, color, s * 0.3, [x - s * 0.55, y], [x - s * 0.12, y + s * 0.42], [x + s * 0.6, y - s * 0.45]);
const robot = (p: Pen, x: number, y: number, s: number) => {
  p.save();
  p.translate(x, y);
  p.scale(s, s);
  line(p, INK, 6, [0, -62], [0, -84]);
  dot(p, 0, -90, 10, GREEN);
  box(p, -52, -64, 104, 74, 22, '#FFFFFF', INK);
  box(p, -38, -48, 76, 42, 14, INK);
  dot(p, -17, -27, 8, LIME);
  dot(p, 17, -27, 8, LIME);
  box(p, -40, 18, 80, 48, 14, '#FFFFFF', INK);
  box(p, -17, 32, 34, 18, 5, GREEN);
  p.restore();
};

const DRAW: ((p: Pen) => void)[] = [
  // a lesson: a picture, and what it teaches
  (p) => {
    box(p, 70, 64, 300, 16, 8, GREEN);
    box(p, 70, 104, 560, 40, 12, INK);
    line(p, LINE, 3, [70, 184], [1210, 184]);
    box(p, 70, 220, 640, 430, 28, STONE);
    [
      [130, OLIVE, 250],
      [130, INK, 330],
      [130, GREEN, 410],
    ].forEach(([x, c, y], i) =>
      box(p, (x as number) + (i % 2) * 18, (y as number) + 30, 170, 66, 14, c as string),
    );
    line(p, INK, 10, [350, 440], [430, 440]);
    line(p, INK, 10, [404, 414], [432, 440], [404, 466]);
    robot(p, 560, 450, 1.7);
    [0, 1, 2, 3].forEach((i) => {
      box(p, 770, 236 + i * 104, 58, 58, 12, i ? PALE : LIME);
      box(p, 856, 242 + i * 104, 330 - i * 34, 18, 9, INK);
      box(p, 856, 272 + i * 104, 250 - (i % 2) * 60, 12, 6, LINE);
    });
  },
  // practice: commands on one side, the robot follows them on the other
  (p) => {
    box(p, 60, 56, 1160, 608, 30, '#FFFFFF', INK);
    [GREEN, LIME, LINE].forEach((c, i) => dot(p, 104 + i * 38, 96, 12, c));
    line(p, INK, 4, [60, 134], [1220, 134]);
    (
      [
        [INK, 300],
        [INK, 240],
        [OLIVE, 270],
        [INK, 300],
        [GREEN, 220],
      ] as const
    ).forEach(([c, w], i) => {
      box(p, 110, 172 + i * 78, w, 64, 14, c);
      box(p, 134, 196 + i * 78, w * 0.5, 16, 8, '#FFFFFF');
    });
    box(p, 110, 580, 160, 56, 28, LIME);
    p.beginPath();
    p.moveTo(176, 592);
    p.lineTo(176, 624);
    p.lineTo(204, 608);
    p.fillStyle = INK;
    p.fill();
    for (let x = 0; x < 5; x++)
      for (let y = 0; y < 4; y++)
        box(p, 570 + x * 122, 164 + y * 120, 112, 110, 18, (x + y) % 2 ? STONE : PALE);
    p.setLineDash([4, 26]);
    line(p, OLIVE, 12, [626, 580], [870, 580], [870, 340], [1114, 340], [1114, 236]);
    p.setLineDash([]);
    line(p, INK, 9, [1096, 262], [1096, 178]);
    p.beginPath();
    p.moveTo(1098, 178);
    p.lineTo(1152, 198);
    p.lineTo(1098, 220);
    p.fillStyle = INK;
    p.fill();
    robot(p, 870, 470, 0.95);
  },
  // homework: a sheet with marks
  (p) => {
    box(p, 0, 0, W, H, 0, STONE);
    p.save();
    p.translate(560, 366);
    p.rotate(-0.05);
    box(p, -330, -310, 660, 640, 24, '#FFFFFF', INK);
    box(p, -280, -262, 300, 32, 10, INK);
    box(p, -280, -210, 190, 14, 7, LINE);
    [0, 1, 2, 3].forEach((i) => {
      const y = -140 + i * 108;
      box(p, -280, y, 62, 62, 14, i < 3 ? PALE : '#FFFFFF', i < 3 ? OLIVE : LINE);
      if (i < 3) tick(p, -250, y + 31, 34, OLIVE);
      box(p, -186, y + 8, 420 - i * 46, 16, 8, INK);
      box(p, -186, y + 38, 300 - (i % 2) * 70, 12, 6, LINE);
    });
    p.restore();
    p.save();
    p.translate(985, 420);
    p.rotate(0.62);
    box(p, -34, -230, 68, 56, 14, GREEN);
    box(p, -34, -180, 68, 300, 0, INK);
    p.beginPath();
    p.moveTo(-34, 120);
    p.lineTo(34, 120);
    p.lineTo(0, 196);
    p.fillStyle = PALE;
    p.fill();
    p.beginPath();
    p.moveTo(-12, 169);
    p.lineTo(12, 169);
    p.lineTo(0, 196);
    p.fillStyle = INK;
    p.fill();
    p.restore();
  },
  // an exam: chosen answers, and how far the student has come
  (p) => {
    box(p, 60, 50, 660, 620, 24, '#FFFFFF', INK);
    [0, 1, 2, 3].forEach((i) => {
      const y = 104 + i * 140;
      box(p, 110, y, 470 - (i % 2) * 90, 20, 10, INK);
      [0, 1, 2, 3].forEach((k) => {
        const at = [1, 3, 0, 2][i] === k;
        dot(p, 132 + k * 144, y + 68, 24, at ? OLIVE : '#FFFFFF', at ? OLIVE : LINE);
        box(p, 168 + k * 144, y + 62, 66, 12, 6, LINE);
      });
    });
    p.lineCap = 'round';
    p.lineWidth = 44;
    p.beginPath();
    p.arc(980, 350, 170, 0, 7);
    p.strokeStyle = PALE;
    p.stroke();
    p.beginPath();
    p.arc(980, 350, 170, -Math.PI / 2, Math.PI * 1.12);
    p.strokeStyle = OLIVE;
    p.stroke();
    tick(p, 980, 350, 120, INK);
    [0, 1, 2].forEach((i) => box(p, 868 + i * 82, 600, 62, 20, 10, i < 2 ? OLIVE : LINE));
  },
];

const drawn: string[] = [];
export function stepPicture(n: number) {
  if (!drawn[n]) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const p = c.getContext('2d');
    if (!p) return null;
    box(p, 0, 0, W, H, 0, '#FDFDFC');
    DRAW[n]!(p);
    drawn[n] = c.toDataURL();
  }
  return drawn[n]!;
}
