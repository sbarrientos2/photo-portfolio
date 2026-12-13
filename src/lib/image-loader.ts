'use client';

import type { ImageLoaderProps } from 'next/image';

const UPLOAD_SEGMENT = '/image/upload/';

/** quality={100} on a next/image asks Cloudinary for its highest automatic setting (q_auto:best). */
const BEST = 100;

export function isCloudinary(src: string) {
  return src.includes('res.cloudinary.com') && src.includes(UPLOAD_SEGMENT);
}

/**
 * A Cloudinary rendition of `src`, `width` pixels wide at most (never
 * upscaled). `best` uses q_auto:best, which keeps fine detail and grain;
 * otherwise q_auto:good, which is visually lossless at thumbnail sizes.
 * f_auto lets Cloudinary pick the most efficient format the browser takes.
 */
export function photoUrl(src: string, width: number, best = true): string {
  if (!isCloudinary(src)) return src;
  const transform = `f_auto,${best ? 'q_auto:best' : 'q_auto:good'},c_limit,w_${Math.round(width)}`;
  return src.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}${transform}/`);
}

/**
 * next/image loader. Pass quality={100} for photos shown large (heroes,
 * stories, the viewer); everything else gets q_auto:good. Other sources are
 * passed through unchanged.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (isCloudinary(src)) return photoUrl(src, width, (quality ?? 0) >= BEST);
  return `${src}${src.includes('?') ? '&' : '?'}w=${width}`;
}
