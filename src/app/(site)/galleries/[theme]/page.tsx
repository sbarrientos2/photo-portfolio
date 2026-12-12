import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { site } from '@/config/site';
import { getSite } from '@/lib/data';
import { destinationById, photosForTheme, toGallery, topLevel } from '@/lib/site-helpers';
import FilteredGallery from '@/components/site/FilteredGallery';
import { Container, PageIntro } from '@/components/site/Section';

type Props = { params: Promise<{ theme: string }> };

export function generateStaticParams() {
  return site.themes.map((t) => ({ theme: t.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { theme } = await params;
  const t = site.themes.find((x) => x.id === theme);
  return t ? { title: t.title, description: t.blurb } : { title: 'Not found' };
}

export default async function ThemePage({ params }: Props) {
  const { theme } = await params;
  const t = site.themes.find((x) => x.id === theme);
  if (!t) notFound();

  const s = await getSite();
  const photos = photosForTheme(s, t.id);
  if (photos.length === 0) notFound();

  // Group by country, so regions filter under their parent.
  const countryOf = (categoryId: string) => {
    const d = destinationById(s.destinations, categoryId);
    return d?.parentId && destinationById(s.destinations, d.parentId) ? d.parentId : categoryId;
  };
  const gallery = toGallery(s.destinations, photos).map((p, i) => ({ ...p, group: countryOf(photos[i].categoryId) }));
  const used = new Set(gallery.map((p) => p.group));
  const groups = topLevel(s.destinations).filter((d) => used.has(d.id)).map((d) => ({ id: d.id, title: d.title }));
  const others = site.themes.filter((x) => x.id !== t.id);

  return (
    <>
      <PageIntro eyebrow="Gallery" title={t.title}>
        {t.blurb}
      </PageIntro>
      <Container>
        <FilteredGallery photos={gallery} groups={groups} label={`${t.title} photographs`} />

        {others.length > 0 && (
          <nav aria-label="Other galleries" className="mt-[clamp(5rem,10vw,8rem)] flex flex-wrap items-baseline gap-x-10 gap-y-4 border-t border-rule pt-8">
            <span className="eyebrow text-ink-3">Other galleries</span>
            {others.map((o) => (
              <Link key={o.id} href={`/galleries/${o.id}`} className="display link-underline text-[2rem]">
                {o.title}
              </Link>
            ))}
          </nav>
        )}
      </Container>
    </>
  );
}
