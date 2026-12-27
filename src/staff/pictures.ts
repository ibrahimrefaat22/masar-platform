/** Larger slides stay larger, up to 4K. */
const WIDTH = 3840;
/** File names in the order people expect: 2 before 10. */
export const inOrder = (files: File[]) =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true, sensitivity: 'base' }));

const encode = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((done) => canvas.toBlob(done, type, quality));

/** Makes a slide small enough to store, without changing what it shows. The original stays with the person. */
export async function shrink(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error('wrong_type');
  });
  const scale = Math.min(1, WIDTH / picture.width),
    canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const paint = canvas.getContext('2d')!;
  paint.imageSmoothingQuality = 'high';
  paint.fillStyle = '#fff';
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(picture, 0, 0, canvas.width, canvas.height);
  picture.close();
  // Safari cannot write WebP and answers with another type
  const webp = await encode(canvas, 'image/webp', 0.95),
    small = webp?.type === 'image/webp' ? webp : await encode(canvas, 'image/jpeg', 0.94);
  if (!small) throw new Error('wrong_type');
  return small;
}
