import { useEffect, useRef } from 'react';

/** Full screen, and on a phone lying on its side, where the slide is biggest. */
export function fillScreen() {
  const side = screen.orientation as ScreenOrientation & { lock?: (to: string) => Promise<void> };
  document.documentElement
    .requestFullscreen?.()
    .then(() => {
      if (matchMedia('(pointer: coarse)').matches) return side.lock?.('landscape');
    })
    .catch(() => {});
}

/** A small copy of a slide. The full picture is let go at once, so that a long lesson stays light. */
export function Thumb({ picture }: { picture: Blob | undefined }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!picture) return;
    let gone = false;
    createImageBitmap(picture, { resizeWidth: 400, resizeQuality: 'high' }).then(
      (small) => {
        const c = canvas.current;
        if (c && !gone) {
          c.width = small.width;
          c.height = small.height;
          c.getContext('2d')!.drawImage(small, 0, 0);
        }
        small.close();
      },
      () => {},
    );
    return () => {
      gone = true;
    };
  }, [picture]);
  return <canvas ref={canvas} width={16} height={9} aria-hidden="true" />;
}
