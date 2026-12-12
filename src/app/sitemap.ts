import type { MetadataRoute } from 'next';
import { site } from '@/config/site';
import { getSite } from '@/lib/data';
import { publishedStories, themesWithPhotos } from '@/lib/site-helpers';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const s = await getSite();
  const url = (path: string) => `${site.url}${path}`;
  return [
    { url: url('/'), priority: 1 },
    { url: url('/destinations'), priority: 0.8 },
    { url: url('/about'), priority: 0.5 },
    ...s.destinations.filter((d) => d.photos.length).map((d) => ({ url: url(`/destinations/${d.id}`), priority: 0.7 })),
    ...(publishedStories(s).length ? [{ url: url('/stories'), priority: 0.8 }] : []),
    ...publishedStories(s).map((st) => ({
      url: url(`/stories/${st.id}`),
      lastModified: st.publishedAt ?? undefined,
      priority: 0.7,
    })),
    ...(themesWithPhotos(s).length ? [{ url: url('/galleries'), priority: 0.6 }] : []),
    ...themesWithPhotos(s).map((t) => ({ url: url(`/galleries/${t.id}`), priority: 0.6 })),
  ];
}
