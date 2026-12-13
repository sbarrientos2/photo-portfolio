import type { PhotoExif } from './types';

/**
 * Pure helpers for camera details: validating what the browser sends and
 * formatting it for display. Reading files lives in exif-read.ts so the
 * public site never ships the metadata parser.
 */

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

/** "ILCE-7M4" → "Sony A7 IV", "ILCE-7RM5" → "Sony A7R V"; other brands keep their own model name. */
export function cameraName(make?: string, model?: string): string | undefined {
  const m = model?.trim();
  if (!m) return undefined;
  const sony = /^ILCE-(\d+)([A-Z]*?)(?:M(\d))?$/.exec(m);
  if (sony) {
    const [, num, letters, gen] = sony;
    return `Sony A${num}${letters}${gen ? ` ${ROMAN[Number(gen)] ?? gen}` : ''}`;
  }
  const brand = make?.trim().split(/\s+/)[0];
  if (!brand || m.toLowerCase().includes(brand.toLowerCase())) return m;
  return `${brand[0].toUpperCase()}${brand.slice(1).toLowerCase()} ${m}`;
}

const num = (v: unknown, min: number, max: number) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : undefined;
const str = (v: unknown, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);

/** Accepts only the known fields with sane values; anything else is dropped. */
export function cleanExif(input: unknown): PhotoExif | null {
  if (!input || typeof input !== 'object') return null;
  const x = input as Record<string, unknown>;
  const takenAt = typeof x.takenAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x.takenAt) ? x.takenAt : undefined;
  const out: PhotoExif = {
    camera: str(x.camera),
    lens: str(x.lens),
    focal: num(x.focal, 1, 5000),
    aperture: num(x.aperture, 0.5, 128),
    shutter: num(x.shutter, 1e-6, 3600),
    iso: num(x.iso, 1, 10_000_000),
    takenAt,
  };
  for (const k of Object.keys(out) as (keyof PhotoExif)[]) if (out[k] === undefined) delete out[k];
  return out;
}

function shutterText(s: number) {
  if (s >= 1) return `${Math.round(s * 10) / 10} s`;
  return `1/${Math.round(1 / s)} s`;
}

/** "600mm · ƒ/6.3 · 1/60 s · ISO 6400" */
export function exposureText(e: PhotoExif | null | undefined): string {
  if (!e) return '';
  return [
    e.focal && `${Math.round(e.focal)}mm`,
    e.aperture && `ƒ/${Math.round(e.aperture * 10) / 10}`,
    e.shutter && shutterText(e.shutter),
    e.iso && `ISO ${e.iso}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** "Sony A7 IV · FE 200-600mm F5.6-6.3 G OSS" */
export function gearText(e: PhotoExif | null | undefined): string {
  if (!e) return '';
  return [e.camera, e.lens].filter(Boolean).join(' · ');
}

const asDate = (ymd: string) => new Date(`${ymd}T12:00:00Z`);

/** "26 Aug 2026" */
export const formatDay = (ymd: string) =>
  asDate(ymd).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** "August 2026" */
export const formatMonth = (ymd: string) =>
  asDate(ymd).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
