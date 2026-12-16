import Image from 'next/image';
import Link from 'next/link';
import { site } from '@/config/site';
import { getSite } from '@/lib/data';
import {
  allPhotos,
  allPhotosOf,
  childrenOf,
  coverOf,
  displayCaption,
  featuredPhotos,
  pad2,
  placeName,
  publishedStories,
  ratioOf,
  storyCover,
  themesWithPhotos,
  toGallery,
  visibleTopLevel,
} from '@/lib/site-helpers';
import { coverSizes } from '@/lib/image-sizes';
import HeroSlideshow from '@/components/site/HeroSlideshow';
import DestinationIndex from '@/components/site/DestinationIndex';
import Gallery from '@/components/site/Gallery';
import StoryCard from '@/components/site/StoryCard';
import { Container, SectionHeader } from '@/components/site/Section';
import type { Photo } from '@/lib/types';

/** Up to `per` photos from each destination, interleaved, so the selection spans every trip. */
function interleave(groups: Photo[][], per: number, max: number) {
  const out: Photo[] = [];
  for (let i = 0; i < per; i++) for (const g of groups) if (g[i] && out.length < max) out.push(g[i]);
  return out;
}

export default async function HomePage() {
  const s = await getSite();
  const destinations = visibleTopLevel(s);
  const stories = publishedStories(s);
  const themes = themesWithPhotos(s);

  // Hero: starred photos, landscape-oriented ones first (they fill a screen best).
  const featured = featuredPhotos(s);
  const wide = featured.filter((p) => ratioOf(p) >= 1.2);
  const heroPhotos = (wide.length >= 2 ? wide : featured).slice(0, 6);
  const slides = heroPhotos.map((p) => {
    const top = destinations.find((d) => allPhotosOf(s.destinations, d).some((x) => x.id === p.id));
    return {
      src: p.src,
      ratio: ratioOf(p),
      place: top?.title ?? placeName(s.destinations, p.categoryId),
      caption: displayCaption(p.caption),
      href: `/destinations/${top?.id ?? p.categoryId}`,
    };
  });

  const rows = destinations.map((d) => {
    const cover = coverOf(s.destinations, d);
    const regions = childrenOf(s.destinations, d.id).map((c) => c.title);
    return {
      id: d.id,
      title: d.title,
      detail: d.subtitle || (regions.length ? regions.join(' · ') : null),
      count: allPhotosOf(s.destinations, d).length,
      cover: cover ? { src: cover.src, ratio: ratioOf(cover), alt: displayCaption(cover.caption) || d.title } : null,
    };
  });

  const selected = interleave(
    destinations.map((d) => allPhotosOf(s.destinations, d).filter((p) => !heroPhotos.includes(p))),
    3,
    12
  );

  const totalPhotos = allPhotos(s).length;
  let n = 0;
  const next = () => pad2(++n);

  return (
    <>
      {slides.length > 0 ? (
        <HeroSlideshow slides={slides} eyebrow={site.tagline} />
      ) : (
        <Container className="pt-[calc(var(--header-h)+6rem)]">
          <h1 className="display text-[clamp(3.4rem,10vw,9rem)]">{site.name}</h1>
        </Container>
      )}

      {/* Intro */}
      <Container className="py-[clamp(5rem,11vw,10rem)]">
        <div className="grid gap-10 md:grid-cols-12">
          <p
            className="display text-[clamp(2rem,4.4vw,3.9rem)] leading-[1.08] md:col-span-8"
            data-reveal
          >
            {site.intro.statement}
          </p>
          <div className="md:col-span-3 md:col-start-10 md:pt-3" data-reveal style={{ '--reveal-delay': '150ms' } as React.CSSProperties}>
            <p className="leading-relaxed text-ink-2">{site.intro.body}</p>
            <p className="numeral mt-6 text-xs text-ink-3">
              {destinations.length} destinations · {totalPhotos} photographs
            </p>
            <Link href="/about" className="eyebrow link-underline mt-6 inline-block pb-1">
              About me →
            </Link>
          </div>
        </div>
      </Container>

      {/* Destinations */}
      {rows.length > 0 && (
        <Container>
          <SectionHeader
            index={next()}
            eyebrow="Destinations"
            title="Where the camera has been"
            link={{ href: '/destinations', label: 'All destinations' }}
          />
          <DestinationIndex rows={rows} />
        </Container>
      )}

      {/* Stories */}
      {stories.length > 0 && (
        <Container className="pt-[clamp(6rem,12vw,11rem)]">
          <SectionHeader
            index={next()}
            eyebrow="Stories"
            title="Notes from the road"
            link={stories.length > 1 ? { href: '/stories', label: 'All stories' } : undefined}
          />
          <StoryCard
            story={stories[0]}
            cover={storyCover(stories[0])}
            place={stories[0].destinationId ? placeName(s.destinations, stories[0].destinationId) : null}
            size="feature"
          />
          {stories.length > 1 && (
            <div className="mt-[clamp(3.5rem,6vw,5rem)] grid gap-12 md:grid-cols-3 md:gap-8">
              {stories.slice(1, 4).map((st) => (
                <StoryCard
                  key={st.id}
                  story={st}
                  cover={storyCover(st)}
                  place={st.destinationId ? placeName(s.destinations, st.destinationId) : null}
                />
              ))}
            </div>
          )}
        </Container>
      )}

      {/* Themed galleries */}
      {themes.length > 0 && (
        <section className="mt-[clamp(6rem,12vw,11rem)] bg-night py-[clamp(5rem,10vw,9rem)] text-paper">
          <Container>
            <SectionHeader index={next()} eyebrow="Galleries" title="Seen by subject" tone="dark" />
            <div className={`grid gap-4 md:gap-6 ${themes.length === 1 ? '' : themes.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'}`}>
              {themes.map((t, i) => {
                const cover = t.photos[0];
                return (
                  <Link
                    key={t.id}
                    href={`/galleries/${t.id}`}
                    className="group relative block aspect-[3/4] overflow-hidden bg-night-2 md:aspect-[4/5.4]"
                    data-reveal
                    style={{ '--reveal-delay': `${i * 120}ms` } as React.CSSProperties}
                  >
                    <Image
                      src={cover.src}
                      alt=""
                      fill
                      sizes={coverSizes(ratioOf(cover), [
                        ['(min-width: 768px)', themes.length === 1 ? '92vw' : themes.length === 2 ? '46vw' : '31vw', 4 / 5.4],
                        [null, '100vw', 3 / 4],
                      ])}
                      quality={100}
                      className="object-cover opacity-85 transition-[transform,opacity] duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.04] group-hover:opacity-100"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-night/80 via-night/5 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
                      <p className="numeral text-xs text-paper/70">
                        {t.photos.length} {t.photos.length === 1 ? 'photograph' : 'photographs'}
                      </p>
                      <h3 className="display mt-3 text-[clamp(2rem,3.2vw,3rem)]">{t.title}</h3>
                      <p className="mt-2 max-w-[30ch] text-sm text-paper/75">{t.blurb}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Container>
        </section>
      )}

      {/* Selected frames */}
      {selected.length > 0 && (
        <Container className="pt-[clamp(6rem,12vw,11rem)]">
          <SectionHeader index={next()} eyebrow="Selected frames" title="A few favourites" />
          <Gallery photos={toGallery(s.destinations, selected)} label="Selected photographs" />
        </Container>
      )}
    </>
  );
}
