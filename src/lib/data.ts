import { cache } from 'react';
import { sql, initDb } from './db';
import type { Destination, Photo, PhotoExif, Site, Story, StoryBlock } from './types';

type Row = Record<string, unknown>;

function toPhoto(r: Row): Photo {
  return {
    id: r.id as string,
    categoryId: r.category_id as string,
    src: r.src as string,
    caption: (r.caption as string) || null,
    description: (r.description as string) || null,
    width: (r.width as number) ?? null,
    height: (r.height as number) ?? null,
    themes: (r.themes as string[]) ?? [],
    featured: Boolean(r.featured),
    sortOrder: (r.sort_order as number) ?? 0,
    exif: (r.exif as PhotoExif) ?? null,
  };
}

function toStory(r: Row): Story {
  return {
    id: r.id as string,
    title: r.title as string,
    dek: (r.dek as string) || null,
    destinationId: (r.destination_id as string) || null,
    coverImage: (r.cover_image as string) || null,
    coverWidth: (r.cover_width as number) ?? null,
    coverHeight: (r.cover_height as number) ?? null,
    blocks: (r.blocks as StoryBlock[]) ?? [],
    published: Boolean(r.published),
    publishedAt: (r.published_at as string) || null,
    sortOrder: (r.sort_order as number) ?? 0,
  };
}

async function loadSite(): Promise<Site> {
  await initDb();
  const [cats, photos, stories] = await Promise.all([
    sql`SELECT id, title, subtitle, description, cover_image, parent_id, sort_order
        FROM categories ORDER BY sort_order ASC, id ASC`,
    sql`SELECT id, category_id, src, caption, description, width, height, themes, featured, sort_order, exif
        FROM photos ORDER BY sort_order ASC, id ASC`,
    sql`SELECT id, title, dek, destination_id, cover_image, cover_width, cover_height, blocks,
               published, published_at::text AS published_at, sort_order
        FROM stories ORDER BY published_at DESC NULLS LAST, sort_order ASC, created_at DESC`,
  ]);

  const byCategory = new Map<string, Photo[]>();
  for (const r of photos) {
    const p = toPhoto(r);
    const list = byCategory.get(p.categoryId) ?? [];
    list.push(p);
    byCategory.set(p.categoryId, list);
  }

  const destinations: Destination[] = cats.map((r) => ({
    id: r.id as string,
    title: r.title as string,
    subtitle: (r.subtitle as string) || null,
    description: (r.description as string) || null,
    coverImage: (r.cover_image as string) || null,
    parentId: (r.parent_id as string) || null,
    sortOrder: (r.sort_order as number) ?? 0,
    photos: byCategory.get(r.id as string) ?? [],
  }));

  return { destinations, stories: stories.map(toStory) };
}

/**
 * Everything the site needs, deduplicated per request. Deliberately throws on
 * a database error: a failed build keeps the previous deployment live and a
 * failed revalidation keeps serving the last good page, whereas swallowing the
 * error would publish (and cache) an empty site.
 */
export const getSite = cache(loadSite);
export const getSiteStrict = getSite;

// ─── Destinations ────────────────────────────────────────────────────────────

export async function addDestination(id: string, title: string, parentId: string | null) {
  await initDb();
  await sql`
    INSERT INTO categories (id, title, parent_id, sort_order)
    VALUES (${id}, ${title}, ${parentId},
            (SELECT COALESCE(MAX(sort_order), -1) + 1 FROM categories))
  `;
}

export async function updateDestination(
  id: string,
  fields: { title: string; subtitle: string | null; description: string | null; parentId: string | null }
) {
  await initDb();
  await sql`
    UPDATE categories
    SET title = ${fields.title}, subtitle = ${fields.subtitle},
        description = ${fields.description}, parent_id = ${fields.parentId}
    WHERE id = ${id}
  `;
}

export async function deleteDestination(id: string) {
  await initDb();
  await sql`DELETE FROM categories WHERE id = ${id}`;
}

export async function setDestinationCover(id: string, src: string) {
  await initDb();
  await sql`UPDATE categories SET cover_image = ${src} WHERE id = ${id}`;
}

export async function reorderDestinations(ids: string[]) {
  await initDb();
  await sql.transaction(ids.map((id, i) => sql`UPDATE categories SET sort_order = ${i} WHERE id = ${id}`));
}

// ─── Photos ──────────────────────────────────────────────────────────────────

export interface NewPhoto {
  id: string;
  src: string;
  caption: string;
  width: number | null;
  height: number | null;
  exif: PhotoExif | null;
}

export async function addPhotos(categoryId: string, photos: NewPhoto[]) {
  if (photos.length === 0) return;
  await initDb();
  const max = await sql`SELECT COALESCE(MAX(sort_order), -1) AS max FROM photos WHERE category_id = ${categoryId}`;
  let order = max[0].max as number;
  await sql.transaction([
    ...photos.map(
      (p) => sql`
        INSERT INTO photos (id, category_id, src, caption, width, height, sort_order, exif)
        VALUES (${p.id}, ${categoryId}, ${p.src}, ${p.caption}, ${p.width}, ${p.height}, ${++order},
                ${p.exif ? JSON.stringify(p.exif) : null}::jsonb)
      `
    ),
    sql`UPDATE categories SET cover_image = ${photos[0].src} WHERE id = ${categoryId} AND cover_image IS NULL`,
  ]);
}

export async function updatePhoto(
  id: string,
  fields: { caption: string | null; description: string | null; themes: string[]; featured: boolean }
) {
  await initDb();
  await sql`
    UPDATE photos
    SET caption = ${fields.caption}, description = ${fields.description},
        themes = ${fields.themes}, featured = ${fields.featured}
    WHERE id = ${id}
  `;
}

export async function movePhotos(ids: string[], categoryId: string) {
  if (ids.length === 0) return;
  await initDb();
  await sql`UPDATE photos SET category_id = ${categoryId} WHERE id = ANY(${ids})`;
}

export async function deletePhotos(ids: string[]) {
  if (ids.length === 0) return;
  await initDb();
  await sql`DELETE FROM photos WHERE id = ANY(${ids})`;
}

export async function reorderPhotos(categoryId: string, ids: string[]) {
  await initDb();
  await sql.transaction(
    ids.map((id, i) => sql`UPDATE photos SET sort_order = ${i} WHERE id = ${id} AND category_id = ${categoryId}`)
  );
}

export async function bulkUpdatePhotos(
  ids: string[],
  op: { featured?: boolean; addTheme?: string; removeTheme?: string }
) {
  if (ids.length === 0) return;
  await initDb();
  if (op.featured !== undefined) {
    await sql`UPDATE photos SET featured = ${op.featured} WHERE id = ANY(${ids})`;
  }
  if (op.addTheme) {
    await sql`UPDATE photos SET themes = array_append(themes, ${op.addTheme})
              WHERE id = ANY(${ids}) AND NOT (${op.addTheme} = ANY(themes))`;
  }
  if (op.removeTheme) {
    await sql`UPDATE photos SET themes = array_remove(themes, ${op.removeTheme}) WHERE id = ANY(${ids})`;
  }
}

export async function photosMissingDimensions(): Promise<{ id: string; src: string }[]> {
  await initDb();
  const rows = await sql`SELECT id, src FROM photos WHERE width IS NULL OR height IS NULL`;
  return rows as { id: string; src: string }[];
}

export async function setPhotoDimensions(id: string, width: number, height: number) {
  await initDb();
  await sql`UPDATE photos SET width = ${width}, height = ${height} WHERE id = ${id}`;
}

// ─── Stories ─────────────────────────────────────────────────────────────────

export async function addStory(id: string, title: string) {
  await initDb();
  await sql`INSERT INTO stories (id, title) VALUES (${id}, ${title})`;
}

export async function updateStory(
  id: string,
  fields: Omit<Story, 'id' | 'sortOrder'>
) {
  await initDb();
  await sql`
    UPDATE stories SET
      title = ${fields.title},
      dek = ${fields.dek},
      destination_id = ${fields.destinationId},
      cover_image = ${fields.coverImage},
      cover_width = ${fields.coverWidth},
      cover_height = ${fields.coverHeight},
      blocks = ${JSON.stringify(fields.blocks)}::jsonb,
      published = ${fields.published},
      published_at = ${fields.publishedAt},
      updated_at = now()
    WHERE id = ${id}
  `;
}

export async function deleteStory(id: string) {
  await initDb();
  await sql`DELETE FROM stories WHERE id = ${id}`;
}

export async function storyExists(id: string) {
  await initDb();
  const rows = await sql`SELECT 1 FROM stories WHERE id = ${id}`;
  return rows.length > 0;
}

export async function destinationExists(id: string) {
  await initDb();
  const rows = await sql`SELECT 1 FROM categories WHERE id = ${id}`;
  return rows.length > 0;
}

export async function photosMissingExif(): Promise<{ id: string; src: string }[]> {
  await initDb();
  const rows = await sql`SELECT id, src FROM photos WHERE exif IS NULL`;
  return rows.map((r) => ({ id: r.id as string, src: r.src as string }));
}

export async function setPhotoExif(id: string, exif: PhotoExif) {
  await initDb();
  await sql`UPDATE photos SET exif = ${JSON.stringify(exif)}::jsonb WHERE id = ${id}`;
}
