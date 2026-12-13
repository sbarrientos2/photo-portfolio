'use client';

import { readPhotoMeta } from '@/lib/exif-read';
import type { PhotoExif } from '@/lib/types';

export interface UploadedImage {
  src: string;
  width: number | null;
  height: number | null;
  name: string;
  /** Read from the original file, before any resizing strips it. */
  exif: PhotoExif | null;
  /** A title or caption written in Lightroom, if any. */
  caption: string | null;
}

type Signature =
  | { signed: true; signature: string; timestamp: number; folder: string; cloudName: string; apiKey: string }
  | { signed: false };

/** Cloudinary's free plan refuses files over 10 MiB (10,485,760 bytes); stay a little under it. */
const MAX_BYTES = 10_000_000;
/** Its other limit is on pixels; used only if Cloudinary says an image is too large. */
const MAX_PIXELS = 25_000_000;

function encode(bmp: ImageBitmap, w: number, h: number, quality: number): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  return new Promise((resolve) =>
    canvas.toBlob((blob) => {
      canvas.width = canvas.height = 0; // free the memory now, phones run out fast
      resolve(blob);
    }, 'image/jpeg', quality)
  );
}

/**
 * Re-saves a photo that's too big for Cloudinary as a very high quality JPEG.
 * It keeps the full resolution when that fits (most 11-15 MB camera JPEGs drop
 * to 6-9 MB at quality 95 with no visible change), and only then steps the
 * size down, 15% at a time, until it fits.
 */
async function shrink(file: File, maxPixels = Infinity): Promise<File> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    let scale = Math.min(1, Math.sqrt(maxPixels / (bmp.width * bmp.height)));
    for (let step = 0; step < 10; step++, scale *= 0.85) {
      const w = Math.round(bmp.width * scale);
      const h = Math.round(bmp.height * scale);
      for (const quality of [0.95, 0.92]) {
        const blob = await encode(bmp, w, h, quality);
        if (blob && blob.size <= MAX_BYTES) {
          return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', {
            type: 'image/jpeg',
            lastModified: file.lastModified,
          });
        }
      }
    }
  } finally {
    bmp.close();
  }
  throw new Error('too large to upload, even after resizing');
}

const isTooLarge = (message: string) => /too large|megapixel/i.test(message);

async function getSignature(): Promise<Signature> {
  const res = await fetch('/api/upload', { cache: 'no-store' });
  if (!res.ok) throw new Error('Not signed in');
  return res.json();
}

/**
 * Uploads files straight from the browser to Cloudinary (never through our
 * server), three at a time. Uses a signed upload when the server has the
 * Cloudinary secret, otherwise the unsigned "portfolio_upload" preset.
 * Photos over Cloudinary's size limit are re-saved to fit (see shrink) and
 * listed in `resized`.
 */
export async function uploadImages(
  files: File[],
  onProgress: (done: number, total: number) => void
): Promise<{ uploaded: UploadedImage[]; failed: string[]; resized: string[] }> {
  const sig = await getSignature();
  const uploaded: UploadedImage[] = [];
  const failed: string[] = [];
  const resized: string[] = [];
  let done = 0;

  async function send(file: File) {
    const form = new FormData();
    form.append('file', file);
    let cloud: string | undefined;
    if (sig.signed) {
      form.append('api_key', sig.apiKey);
      form.append('timestamp', String(sig.timestamp));
      form.append('signature', sig.signature);
      form.append('folder', sig.folder);
      cloud = sig.cloudName;
    } else {
      form.append('upload_preset', 'portfolio_upload');
      cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
    }
    if (!cloud) throw new Error('Cloudinary is not configured');
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: form });
    const json = await res.json();
    if (!res.ok || !json.secure_url) throw new Error(json.error?.message || 'Upload failed');
    return json as { secure_url: string; width?: number; height?: number };
  }

  const queue = files.map((file, index) => ({ file, index }));
  const results: (UploadedImage | null)[] = new Array(files.length).fill(null);

  async function worker() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { file, index } = job;
      try {
        const meta = await readPhotoMeta(file).catch(() => null);
        let body = file;
        if (file.size > MAX_BYTES) body = await shrink(file);
        let json;
        try {
          json = await send(body);
        } catch (e) {
          // Under 10 MB but still refused (e.g. too many megapixels): shrink to fit and try once more.
          if (!(e instanceof Error) || !isTooLarge(e.message)) throw e;
          body = await shrink(file, MAX_PIXELS);
          json = await send(body);
        }
        if (body !== file) resized.push(file.name);
        results[index] = {
          src: json.secure_url,
          width: json.width ?? null,
          height: json.height ?? null,
          name: file.name,
          exif: meta?.exif ?? null,
          caption: meta?.caption ?? null,
        };
      } catch (e) {
        failed.push(`${file.name}: ${e instanceof Error ? e.message : 'failed'}`);
      } finally {
        onProgress(++done, files.length);
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(3, files.length) }, worker));
  // Keep the order the files were chosen in.
  for (const r of results) if (r) uploaded.push(r);
  return { uploaded, failed, resized };
}
