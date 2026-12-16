import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getSite } from '@/lib/data';
import {
  allPhotosOf,
  childrenOf,
  coverOf,
  destinationById,
  displayCaption,
  parentOf,
  placeName,
  publishedStories,
  ratioOf,
  storyCover,
  toGallery,
  topLevel,
} from '@/lib/site-helpers';
import { DRIFT, coverSizes, heroSizes } from '@/lib/image-sizes';
import Gallery from '@/components/site/Gallery';
import StoryCard from '@/components/site/StoryCard';
import { Container, SectionHeader } from '@/components/site/Section';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const s = await getSite();
  return s.destinations.map((d) => ({ slug: d.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await getSite();
  const d = destinationById(s.destinations, slug);
  if (!d) return { title: 'Not found' };
  const cover = coverOf(s.destinations, d);
  const description =
    d.description?.slice(0, 160) || `Photographs from ${placeName(s.destinations, d.id)} by the photographer.`;
  return {
    title: placeName(s.destinations, d.id),
    description,
    openGraph: cover ? { images: [{ url: cover.src.replace('/image/upload/', '/image/upload/c_fill,w_1200,h_630,f_jpg,q_auto/') }] } : undefined,
  };
}

export default async function DestinationPage({ params }: Props) {
  const { slug } = await params;
  const s = await getSite();
  const d = destinationById(s.destinations, slug);
  if (!d) notFound();

  const parent = parentOf(s.destinations, d);
  const regions = childrenOf(s.destinations, d.id).filter((r) => allPhotosOf(s.destinations, r).length > 0);
  const cover = coverOf(s.destinations, d);
  const all = allPhotosOf(s.destinations, d);
  const stories = publishedStories(s).filter(
    (st) => st.destinationId === d.id || regions.some((r) => r.id === st.destinationId)
  );

  // Previous / next among siblings (countries, or regions of the same country).
  const siblings = (parent ? childrenOf(s.destinations, parent.id) : topLevel(s.destinations)).filter(
    (x) => allPhotosOf(s.destinations, x).length > 0
  );
  const at = siblings.findIndex((x) => x.id === d.id);
  const prev = siblings.length > 1 ? siblings[(at - 1 + siblings.length) % siblings.length] : null;
  const next = siblings.length > 1 ? siblings[(at + 1) % siblings.length] : null;

  const paragraphs = (d.description ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <>
      {/* Hero */}
      <section className="relative h-[88svh] min-h-[520px] overflow-hidden bg-night text-paper">
        {cover && (
          <Image
            src={cover.src}
            alt={displayCaption(cover.caption) || d.title}
            fill
            priority
            sizes={heroSizes(ratioOf(cover), 88, 520, DRIFT)}
            quality={100}
            className="object-cover"
            style={{ animation: 'drift 9s var(--ease-out-quart) both' }}
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/80 via-night/10 to-night/25" />
        <Container className="absolute inset-x-0 bottom-0 pb-[clamp(2.5rem,6vw,4.5rem)]">
          <nav aria-label="Breadcrumb" className="eyebrow animate-rise text-paper/75">
            <Link href="/destinations" className="link-underline">Destinations</Link>
            {parent && (
              <>
                <span className="mx-3 opacity-50">/</span>
                <Link href={`/destinations/${parent.id}`} className="link-underline">{parent.title}</Link>
              </>
            )}
          </nav>
          <h1 className="display mt-5 animate-rise text-[clamp(3.6rem,12vw,11rem)] [animation-delay:150ms]">
            {d.title}
          </h1>
          <div className="mt-5 flex animate-rise flex-wrap items-baseline gap-x-6 gap-y-2 [animation-delay:300ms]">
            {d.subtitle && <p className="font-serif text-xl italic text-paper/90">{d.subtitle}</p>}
            <p className="numeral text-xs text-paper/70">
              {all.length} photographs{regions.length > 0 && ` · ${regions.length} ${regions.length === 1 ? 'region' : 'regions'}`}
            </p>
          </div>
        </Container>
      </section>

      {/* Introduction */}
      {paragraphs.length > 0 && (
        <Container className="py-[clamp(4.5rem,9vw,8rem)]">
          <div className="grid gap-8 md:grid-cols-12">
            <p className="eyebrow text-ink-3 md:col-span-3">About {d.title}</p>
            <div className="space-y-5 md:col-span-7" data-reveal>
              <p className="display text-[clamp(1.6rem,2.6vw,2.3rem)] leading-[1.25]">{paragraphs[0]}</p>
              {paragraphs.slice(1).map((p, i) => (
                <p key={i} className="max-w-[62ch] text-lg leading-relaxed text-ink-2">{p}</p>
              ))}
            </div>
          </div>
        </Container>
      )}

      <div className={paragraphs.length ? '' : 'pt-[clamp(4rem,8vw,7rem)]'} />

      {/* Regions */}
      {regions.length > 0 && (
        <Container className="pb-[clamp(5rem,10vw,9rem)]">
          <SectionHeader eyebrow="Regions" title={`Within ${d.title}`} />
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {regions.map((r, i) => {
              const rc = coverOf(s.destinations, r);
              const count = allPhotosOf(s.destinations, r).length;
              return (
                <li key={r.id} data-reveal style={{ '--reveal-delay': `${(i % 3) * 100}ms` } as React.CSSProperties}>
                  <Link href={`/destinations/${r.id}`} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-paper-3">
                      {rc && (
                        <Image
                          src={rc.src}
                          alt=""
                          fill
                          sizes={coverSizes(ratioOf(rc), [
                            ['(min-width: 1024px)', '33vw', 4 / 5],
                            ['(min-width: 640px)', '50vw', 4 / 5],
                            [null, '100vw', 4 / 5],
                          ])}
                          quality={100}
                          className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04]"
                        />
                      )}
                    </div>
                    <div className="mt-4 flex items-baseline justify-between gap-4">
                      <h3 className="display text-[2rem] transition-colors group-hover:text-accent-deep">{r.title}</h3>
                      <span className="numeral text-xs text-ink-3">{count} photos</span>
                    </div>
                    {r.subtitle && <p className="mt-1 text-ink-2">{r.subtitle}</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </Container>
      )}

      {/* Stories */}
      {stories.length > 0 && (
        <Container className="pb-[clamp(5rem,10vw,9rem)]">
          <SectionHeader eyebrow="Stories" title={`Stories from ${d.title}`} />
          <div className="grid gap-12 md:grid-cols-2 md:gap-8">
            {stories.map((st) => (
              <StoryCard
                key={st.id}
                story={st}
                cover={storyCover(st)}
                place={st.destinationId ? placeName(s.destinations, st.destinationId) : null}
              />
            ))}
          </div>
        </Container>
      )}

      {/* Photographs */}
      {d.photos.length > 0 && (
        <Container>
          {(regions.length > 0 || stories.length > 0) && (
            <SectionHeader eyebrow="Photographs" title={regions.length ? `More from ${d.title}` : 'The photographs'} />
          )}
          <Gallery photos={toGallery(s.destinations, d.photos)} label={`Photographs from ${d.title}`} />
        </Container>
      )}

      {/* Previous / next */}
      {prev && next && (
        <Container className="pt-[clamp(5rem,10vw,9rem)]">
          <nav aria-label="More destinations" className="grid border-t border-rule sm:grid-cols-2">
            <Link href={`/destinations/${prev.id}`} className="group border-b border-rule py-8 sm:border-b-0 sm:border-r sm:pr-8">
              <p className="eyebrow text-ink-3">← Previous</p>
              <p className="display mt-3 text-[clamp(2rem,3.4vw,3rem)] transition-colors group-hover:text-accent-deep">{prev.title}</p>
            </Link>
            <Link href={`/destinations/${next.id}`} className="group py-8 text-right sm:pl-8">
              <p className="eyebrow text-ink-3">Next →</p>
              <p className="display mt-3 text-[clamp(2rem,3.4vw,3rem)] transition-colors group-hover:text-accent-deep">{next.title}</p>
            </Link>
          </nav>
        </Container>
      )}
    </>
  );
}
