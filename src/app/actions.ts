'use server';

import { revalidatePath } from 'next/cache';
import { v4 as uuidv4 } from 'uuid';
import { requireAdmin } from '@/lib/admin';
import * as db from '@/lib/data';
import { slugify } from '@/lib/site-helpers';
import { site } from '@/config/site';
import { cleanExif } from '@/lib/exif';
import { readPhotoMeta } from '@/lib/exif-read';
import type { Story } from '@/lib/types';

/** Every page reads from the same data, so refresh the whole site after a change. */
function refresh() {
  revalidatePath('/', 'layout');
}

const clean = (s: string | null | undefined) => {
  const t = (s ?? '').trim();
  return t.length ? t : null;
};

// ─── Destinations ────────────────────────────────────────────────────────────

export async function createDestination(title: string, parentId: string | null) {
  await requireAdmin();
  const name = title.trim();
  if (!name) throw new Error('Title is required');
  const base = slugify(name) || 'destination';
  let id = base;
  for (let i = 2; await db.destinationExists(id); i++) id = `${base}-${i}`;
  await db.addDestination(id, name, parentId);
  refresh();
  return id;
}

export async function saveDestination(
  id: string,
  fields: { title: string; subtitle: string | null; description: string | null; parentId: string | null }
) {
  await requireAdmin();
  const title = fields.title.trim();
  if (!title) throw new Error('Title is required');
  if (fields.parentId === id) throw new Error('A destination cannot be its own parent');
  await db.updateDestination(id, {
    title,
    subtitle: clean(fields.subtitle),
    description: clean(fields.description),
    parentId: fields.parentId || null,
  });
  refresh();
}

export async function removeDestination(id: string) {
  await requireAdmin();
  await db.deleteDestination(id);
  refresh();
}

export async function setCover(destinationId: string, src: string) {
  await requireAdmin();
  await db.setDestinationCover(destinationId, src);
  refresh();
}

export async function sortDestinations(ids: string[]) {
  await requireAdmin();
  await db.reorderDestinations(ids);
  refresh();
}

// ─── Photos ──────────────────────────────────────────────────────────────────

export async function createPhotos(
  categoryId: string,
  photos: { src: string; caption: string; width: number | null; height: number | null; exif?: unknown }[]
) {
  await requireAdmin();
  const withIds = photos.map((p) => ({
    id: uuidv4(),
    src: p.src,
    caption: p.caption.trim().slice(0, 300),
    width: p.width,
    height: p.height,
    exif: cleanExif(p.exif),
  }));
  await db.addPhotos(categoryId, withIds);
  refresh();
  return withIds.map((p) => p.id);
}

const THEME_IDS = new Set<string>(site.themes.map((t) => t.id));

export async function savePhoto(
  id: string,
  fields: { caption: string | null; description: string | null; themes: string[]; featured: boolean }
) {
  await requireAdmin();
  await db.updatePhoto(id, {
    caption: clean(fields.caption),
    description: clean(fields.description),
    themes: fields.themes.filter((t) => THEME_IDS.has(t)),
    featured: fields.featured,
  });
  refresh();
}

export async function bulkEditPhotos(
  ids: string[],
  op: { featured?: boolean; addTheme?: string; removeTheme?: string }
) {
  await requireAdmin();
  for (const t of [op.addTheme, op.removeTheme]) {
    if (t !== undefined && !THEME_IDS.has(t)) throw new Error('Unknown theme');
  }
  await db.bulkUpdatePhotos(ids, op);
  refresh();
}

export async function removePhotos(ids: string[]) {
  await requireAdmin();
  await db.deletePhotos(ids);
  refresh();
}

export async function relocatePhotos(ids: string[], categoryId: string) {
  await requireAdmin();
  await db.movePhotos(ids, categoryId);
  refresh();
}

export async function sortPhotos(categoryId: string, ids: string[]) {
  await requireAdmin();
  await db.reorderPhotos(categoryId, ids);
  refresh();
}

/**
 * Fills in width/height for photos uploaded before dimensions were stored,
 * using Cloudinary's fl_getinfo. Galleries need them to lay out correctly.
 */
export async function backfillDimensions() {
  await requireAdmin();
  const missing = await db.photosMissingDimensions();
  let fixed = 0;
  const failed: string[] = [];

  const queue = [...missing];
  async function worker() {
    for (let p = queue.shift(); p; p = queue.shift()) {
      try {
        if (!p.src.startsWith('https://res.cloudinary.com/') || !p.src.includes('/image/upload/')) {
          throw new Error('not a Cloudinary image');
        }
        const url = p.src.replace('/image/upload/', '/image/upload/fl_getinfo/');
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const info = (await res.json()) as { input?: { width: number; height: number } };
        if (!info.input?.width || !info.input?.height) throw new Error('no dimensions');
        await db.setPhotoDimensions(p.id, info.input.width, info.input.height);
        fixed++;
      } catch {
        failed.push(p.id);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  refresh();
  return { fixed, failed: failed.length };
}

/**
 * Reads camera details for photos uploaded before they were recorded. Only the
 * first 256 KB of each original is fetched: that's where cameras and Lightroom
 * put the metadata. Photos with nothing to read are marked so they aren't retried.
 */
export async function backfillExif() {
  await requireAdmin();
  const missing = await db.photosMissingExif();
  let read = 0;
  let failed = 0;

  const queue = [...missing];
  async function worker() {
    for (let p = queue.shift(); p; p = queue.shift()) {
      try {
        if (!p.src.startsWith('https://res.cloudinary.com/') || !p.src.includes('/image/upload/')) {
          await db.setPhotoExif(p.id, {});
          continue;
        }
        const res = await fetch(p.src, { headers: { Range: 'bytes=0-262143' }, cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { exif } = await readPhotoMeta(new Uint8Array(await res.arrayBuffer()));
        await db.setPhotoExif(p.id, exif);
        read++;
      } catch {
        failed++;
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  refresh();
  return { read, failed };
}

// ─── Stories ─────────────────────────────────────────────────────────────────

export async function createStory(title: string) {
  await requireAdmin();
  const name = title.trim();
  if (!name) throw new Error('Title is required');
  const base = slugify(name) || 'story';
  let id = base;
  for (let i = 2; await db.storyExists(id); i++) id = `${base}-${i}`;
  await db.addStory(id, name);
  refresh();
  return id;
}

export async function saveStory(id: string, story: Omit<Story, 'id' | 'sortOrder'>) {
  await requireAdmin();
  const title = story.title.trim();
  if (!title) throw new Error('Title is required');
  if (story.publishedAt && !/^\d{4}-\d{2}-\d{2}$/.test(story.publishedAt)) {
    throw new Error('Invalid date');
  }
  await db.updateStory(id, {
    ...story,
    title,
    dek: clean(story.dek),
    destinationId: story.destinationId || null,
    publishedAt: story.publishedAt || (story.published ? new Date().toISOString().slice(0, 10) : null),
  });
  refresh();
}

export async function removeStory(id: string) {
  await requireAdmin();
  await db.deleteStory(id);
  refresh();
}
