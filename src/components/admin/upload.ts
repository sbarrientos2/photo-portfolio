'use client';

export interface UploadedImage {
  src: string;
  width: number | null;
  height: number | null;
  name: string;
}

type Signature =
  | { signed: true; signature: string; timestamp: number; folder: string; cloudName: string; apiKey: string }
  | { signed: false };

async function getSignature(): Promise<Signature> {
  const res = await fetch('/api/upload', { cache: 'no-store' });
  if (!res.ok) throw new Error('Not signed in');
  return res.json();
}

/**
 * Uploads files straight from the browser to Cloudinary (never through our
 * server), three at a time. Uses a signed upload when the server has the
 * Cloudinary secret, otherwise the unsigned "portfolio_upload" preset.
 */
export async function uploadImages(
  files: File[],
  onProgress: (done: number, total: number) => void
): Promise<{ uploaded: UploadedImage[]; failed: string[] }> {
  const sig = await getSignature();
  const uploaded: UploadedImage[] = [];
  const failed: string[] = [];
  let done = 0;

  const queue = files.map((file, index) => ({ file, index }));
  const results: (UploadedImage | null)[] = new Array(files.length).fill(null);

  async function worker() {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const { file, index } = job;
      try {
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
        results[index] = {
          src: json.secure_url,
          width: json.width ?? null,
          height: json.height ?? null,
          name: file.name,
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
  return { uploaded, failed };
}
