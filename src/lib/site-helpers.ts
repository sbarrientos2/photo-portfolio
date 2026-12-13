import { site } from '@/config/site';
import type { Destination, Photo, Site, Story, StoryImage } from './types';

export const DEFAULT_RATIO = 3 / 2;

export function ratioOf(p: { width: number | null; height: number | null }): number {
  return p.width && p.height ? p.width / p.height : DEFAULT_RATIO;
}

export function slugify(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function topLevel(destinations: Destination[]): Destination[] {
  const ids = new Set(destinations.map((d) => d.id));
  return destinations.filter((d) => !d.parentId || !ids.has(d.parentId));
}

export function childrenOf(destinations: Destination[], id: string): Destination[] {
  return destinations.filter((d) => d.parentId === id);
}

/** A destination's own photos followed by those of its regions. */
export function allPhotosOf(destinations: Destination[], d: Destination): Photo[] {
  return [...d.photos, ...childrenOf(destinations, d.id).flatMap((c) => allPhotosOf(destinations, c))];
}

export function coverOf(destinations: Destination[], d: Destination): Photo | null {
  const photos = allPhotosOf(destinations, d);
  if (photos.length === 0) return null;
  return photos.find((p) => p.src === d.coverImage) ?? photos[0];
}

export function destinationById(destinations: Destination[], id: string | null) {
  return id ? destinations.find((d) => d.id === id) ?? null : null;
}

export function parentOf(destinations: Destination[], d: Destination) {
  return destinationById(destinations, d.parentId);
}

/** Destinations that have something to show, in display order. */
export function visibleTopLevel(s: Site): Destination[] {
  return topLevel(s.destinations).filter((d) => allPhotosOf(s.destinations, d).length > 0);
}

export function allPhotos(s: Site): Photo[] {
  return s.destinations.flatMap((d) => d.photos);
}

export function featuredPhotos(s: Site): Photo[] {
  const featured = allPhotos(s).filter((p) => p.featured);
  if (featured.length > 0) return featured;
  // Fallback until photos are starred in the admin: one cover per destination.
  return visibleTopLevel(s)
    .map((d) => coverOf(s.destinations, d))
    .filter((p): p is Photo => p !== null);
}

export function photosForTheme(s: Site, themeId: string): Photo[] {
  return allPhotos(s).filter((p) => p.themes.includes(themeId));
}

export function themesWithPhotos(s: Site) {
  return site.themes
    .map((t) => ({ ...t, photos: photosForTheme(s, t.id) }))
    .filter((t) => t.photos.length > 0);
}

export function publishedStories(s: Site): Story[] {
  return s.stories.filter((st) => st.published);
}

export function storyCover(st: Story): StoryImage | null {
  if (st.coverImage) return { src: st.coverImage, width: st.coverWidth, height: st.coverHeight };
  for (const b of st.blocks) {
    if (b.type === 'photo') return b.image;
    if (b.type === 'row' && b.images[0]) return b.images[0];
  }
  return null;
}

export function readingMinutes(st: Story): number {
  const words = st.blocks
    .filter((b) => b.type === 'text')
    .reduce((n, b) => n + (b.type === 'text' ? b.text.split(/\s+/).filter(Boolean).length : 0), 0);
  return Math.max(1, Math.round(words / 220));
}

export function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Caption for public display: hide camera filenames like DSC03225 or 1000083565. */
export function displayCaption(caption: string | null | undefined): string | null {
  if (!caption) return null;
  const c = caption.trim();
  if (/^(DSC|IMG|_?DSC|PXL|MVIMG)?[_-]?\d{3,}([ _-]?\(\d+\))?([-_]\d+)?$/i.test(c)) return null;
  return c || null;
}

export function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/** "Lombok, Indonesia" for regions, "Chile" for countries. */
export function placeName(destinations: Destination[], id: string): string {
  const d = destinationById(destinations, id);
  if (!d) return '';
  const parent = parentOf(destinations, d);
  return parent ? `${d.title}, ${parent.title}` : d.title;
}

export function toGallery(destinations: Destination[], photos: Photo[]) {
  return photos.map((p) => ({
    id: p.id,
    src: p.src,
    width: p.width,
    height: p.height,
    caption: displayCaption(p.caption),
    place: placeName(destinations, p.categoryId),
    exif: site.showCameraDetails ? p.exif : null,
  }));
}
