/**
 * `sizes` values for next/image.
 *
 * The browser picks which file to download from `sizes` × the screen's pixel
 * density, before layout. So `sizes` must say how wide the photo is *drawn*,
 * not how wide its frame is. With `object-cover`, a photo with wider
 * proportions than its frame is drawn wider than the frame and cropped: a
 * landscape photo filling a tall phone screen is drawn about three screens
 * wide. Saying "100vw" there downloads a third of the pixels it needs.
 */

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** `len` ("33vw", "1200px") multiplied by `k`. */
function scale(len: string, k: number): string {
  if (k <= 1.001) return len;
  const m = /^(\d+(?:\.\d+)?)(vw|vh|px)$/.exec(len);
  return m ? `${r3(Number(m[1]) * k)}${m[2]}` : `calc(${len} * ${r3(k)})`;
}

/** One `sizes` entry: media condition (null for the last), frame width, frame proportions (w/h). */
export type FrameRule = [media: string | null, width: string, frameRatio: number];

/**
 * A photo cropped to fill a frame of fixed proportions (`aspect-[4/5]` and
 * similar). Each rule gives the frame's width and proportions at that
 * breakpoint, in `sizes` order.
 */
export function coverSizes(photoRatio: number, rules: FrameRule[]): string {
  return rules
    .map(([media, width, frame]) => {
      const len = scale(width, Math.max(1, photoRatio / frame));
      return media ? `${media} ${len}` : len;
    })
    .join(', ');
}

/** Hero images start their drift animation at scale(1.06); fetch enough for that. */
export const DRIFT = 1.06;

/**
 * A full-width hero `heightVh` of the viewport tall (but at least
 * `minHeightPx`), photo cropped to fill it. `overscan` accounts for a zoom
 * animation.
 */
export function heroSizes(photoRatio: number, heightVh: number, minHeightPx: number, overscan = 1): string {
  const h = heightVh / 100;
  // Short screens (landscape phones): min-height sets the frame height.
  const minW = photoRatio * minHeightPx;
  const short = `(max-height: ${Math.floor(minHeightPx / h)}px) and (max-width: ${Math.round(minW)}px) ${Math.round(minW * overscan)}px`;
  // Screens narrower than the photo (portrait phones, tablets): drawn at frame height × photo ratio.
  const a = photoRatio * h;
  const narrow = `(max-aspect-ratio: ${Math.round(a * 1000)}/1000) ${r3(a * 100 * overscan)}vh`;
  return `${short}, ${narrow}, ${r3(100 * overscan)}vw`;
}

/**
 * A tile in the justified gallery (`.justified` in globals.css): base width is
 * proportions × row height, and tiles grow to fill the row (up to 1.9×; 1.5×
 * covers nearly every row without over-fetching the rest), never wider than
 * the container.
 */
export function justifiedSizes(photoRatio: number): string {
  const GROW = 1.5;
  const w = (rowPx: number) => photoRatio * rowPx * GROW;
  // Phones: rows 150px tall, container ≈ 100vw minus gutters.
  const phone = w(150) >= 600 ? '100vw' : `${Math.round(w(150))}px`;
  // Up to 1384px: rows are 26vw tall, container ≈ 92vw.
  const mid = Math.min(92, r3(photoRatio * 26 * GROW));
  // Wider: rows are 360px; container is 1600px max minus gutters (1488px).
  const wide = Math.round(w(360));
  return [
    `(max-width: 640px) ${phone}`,
    `(max-width: 1384px) ${mid}vw`,
    `(max-width: 1599px) ${wide >= 1273 ? '92vw' : `${wide}px`}`,
    `${Math.min(wide, 1488)}px`,
  ].join(', ');
}

/**
 * One image in a story row (`flex: ratio`), sharing a 1200px-max container
 * with the others in proportion to their aspect ratios.
 */
export function rowSizes(share: number): string {
  return `(min-width: 1200px) ${Math.round(share * 1104)}px, (min-width: 640px) ${r3(share * 92)}vw, 100vw`;
}
