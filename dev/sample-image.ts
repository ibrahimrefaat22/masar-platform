/** Draws a plain picture with a large number, so sample slides can be told apart without any real content. */
import { crc32, deflateSync } from 'node:zlib';

const DIGITS = [
  '111101101101111',
  '010110010010111',
  '111001111100111',
  '111001111001111',
  '101101111001001',
  '111100111001111',
  '111100111101111',
  '111001010010010',
  '111101111101111',
  '111101111001111',
];
const COLORS: [bg: number[], ink: number[]][] = [
  [
    [239, 241, 236],
    [54, 99, 19],
  ],
  [
    [10, 10, 10],
    [200, 245, 90],
  ],
  [
    [221, 232, 211],
    [10, 10, 10],
  ],
  [
    [54, 99, 19],
    [255, 255, 255],
  ],
];

const chunk = (type: string, data: Buffer) => {
  const body = Buffer.concat([Buffer.from(type), data]),
    out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};

export function sampleImage(n: number, width = 1920, height = 1080): Uint8Array {
  const [bg, ink] = COLORS[n % COLORS.length]!,
    text = String(n),
    cell = Math.round(height / 9),
    left = Math.round((width - (text.length * 4 - 1) * cell) / 2),
    top = cell * 2;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const cx = Math.floor((x - left) / cell),
        row = Math.floor((y - top) / cell),
        digit = Math.floor(cx / 4),
        col = cx % 4;
      const on =
        x >= left &&
        row >= 0 &&
        row < 5 &&
        col < 3 &&
        digit < text.length &&
        DIGITS[+text[digit]!]![row * 3 + col] === '1';
      raw.set(on ? ink : bg, y * (width * 3 + 1) + 1 + x * 3);
    }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

export const samplePdf = (title: string) => {
  const stream = `BT /F1 40 Tf 60 700 Td (${title}) Tj ET`;
  const parts = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ];
  let out = '%PDF-1.4\n';
  const at = parts.map((p, i) => {
    const o = out.length;
    out += `${i + 1} 0 obj\n${p}\nendobj\n`;
    return o;
  });
  const xref = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(out);
};
