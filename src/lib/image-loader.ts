'use client';

import type { ImageLoaderProps } from 'next/image';

const UPLOAD_SEGMENT = '/image/upload/';

/**
 * next/image loader. Cloudinary images are resized and converted on
 * Cloudinary's CDN (f_auto picks AVIF/WebP), so originals of 8MB+ arrive
 * as small, sharp files. Other sources are passed through unchanged.
 */
export default function imageLoader({ src, width, quality }: ImageLoaderProps): string {
  if (src.includes('res.cloudinary.com') && src.includes(UPLOAD_SEGMENT)) {
    const q = quality ? `q_${quality}` : 'q_auto:good';
    const transform = `f_auto,${q},c_limit,w_${width}`;
    return src.replace(UPLOAD_SEGMENT, `${UPLOAD_SEGMENT}${transform}/`);
  }
  return `${src}${src.includes('?') ? '&' : '?'}w=${width}`;
}
