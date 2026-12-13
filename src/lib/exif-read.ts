import exifr from 'exifr';
import { cameraName, cleanExif } from './exif';
import type { PhotoExif } from './types';

/** Captions cameras write by themselves; not worth keeping. */
const JUNK_CAPTION = /^(sony dsc|olympus digital camera|digital camera|default|untitled)?$/i;

/** XMP language-alternative values arrive as { lang, value } objects or arrays of them. */
function text(v: unknown): string | undefined {
  if (typeof v === 'string') return v.trim() || undefined;
  if (Array.isArray(v)) return v.map(text).find(Boolean);
  if (v && typeof v === 'object' && 'value' in v) return text((v as { value: unknown }).value);
  return undefined;
}

/**
 * Reads camera details (and any title or caption written in Lightroom) from a
 * photo file. Works in the browser (File) and on the server (bytes). Location
 * is never read.
 */
export async function readPhotoMeta(
  input: Blob | ArrayBuffer | Uint8Array
): Promise<{ exif: PhotoExif; caption: string | null }> {
  const t = (await exifr.parse(input as ArrayBuffer, {
    tiff: true,
    exif: true,
    xmp: true,
    iptc: true,
    gps: false,
    ifd1: false,
    interop: false,
    reviveValues: false, // keep dates as written: the camera's local time, no time zone guessing
    mergeOutput: true,
  })) as Record<string, unknown> | undefined;
  if (!t) return { exif: {}, caption: null };

  const date = text(t.DateTimeOriginal) ?? text(t.CreateDate);
  const ymd = date && /^(\d{4})[:-](\d{2})[:-](\d{2})/.exec(date);
  const lens = text(t.LensModel);

  const exif = cleanExif({
    camera: cameraName(text(t.Make), text(t.Model)),
    lens: lens && !/^-+$/.test(lens) ? lens : undefined,
    focal: t.FocalLength,
    aperture: t.FNumber,
    shutter: t.ExposureTime,
    iso: t.ISO ?? t.PhotographicSensitivity,
    takenAt: ymd ? `${ymd[1]}-${ymd[2]}-${ymd[3]}` : undefined,
  }) ?? {};

  const caption = [t.title, t.ObjectName, t.description, t.Caption, t.ImageDescription]
    .map(text)
    .find((c) => c && !JUNK_CAPTION.test(c));
  return { exif, caption: caption ? caption.slice(0, 300) : null };
}
