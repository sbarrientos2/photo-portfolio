import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getSite } from '@/lib/data';
import { site } from '@/config/site';
import { DRIFT, heroSizes } from '@/lib/image-sizes';
import { formatDate, placeName, publishedStories, ratioOf, readingMinutes, storyCover } from '@/lib/site-helpers';
import StoryBody from '@/components/site/StoryBody';
import StoryCard from '@/components/site/StoryCard';
import { Container } from '@/components/site/Section';

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const s = await getSite();
  return publishedStories(s).map((st) => ({ slug: st.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const s = await getSite();
  const st = publishedStories(s).find((x) => x.id === slug);
  if (!st) return { title: 'Not found' };
  const cover = storyCover(st);
  return {
    title: st.title,
    description: st.dek ?? undefined,
    openGraph: {
      type: 'article',
      title: st.title,
      description: st.dek ?? undefined,
      publishedTime: st.publishedAt ?? undefined,
      authors: [site.name],
      images: cover
        ? [{ url: cover.src.replace('/image/upload/', '/image/upload/c_fill,w_1200,h_630,f_jpg,q_auto/') }]
        : undefined,
    },
  };
}

export default async function StoryPage({ params }: Props) {
  const { slug } = await params;
  const s = await getSite();
  const stories = publishedStories(s);
  const at = stories.findIndex((x) => x.id === slug);
  if (at === -1) notFound();
  const st = stories[at];

  const cover = storyCover(st);
  const place = st.destinationId ? placeName(s.destinations, st.destinationId) : null;
  const date = formatDate(st.publishedAt);
  const next = stories.length > 1 ? stories[(at + 1) % stories.length] : null;

  return (
    <article>
      <header className="relative h-[92svh] min-h-[560px] overflow-hidden bg-night text-paper">
        {cover && (
          <Image
            src={cover.src}
            alt=""
            fill
            priority
            sizes={heroSizes(ratioOf(cover), 92, 560, DRIFT)}
            quality={100}
            className="object-cover"
            style={{ animation: 'drift 9s var(--ease-out-quart) both' }}
          />
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/85 via-night/20 to-night/25" />
        <Container className="absolute inset-x-0 bottom-0 pb-[clamp(2.5rem,6vw,5rem)]">
          <div className="max-w-5xl">
            <p className="eyebrow animate-rise text-paper/75">
              <Link href="/stories" className="link-underline">Stories</Link>
              {place && (
                <>
                  <span className="mx-3 opacity-50">/</span>
                  {st.destinationId ? (
                    <Link href={`/destinations/${st.destinationId}`} className="link-underline">{place}</Link>
                  ) : (
                    place
                  )}
                </>
              )}
            </p>
            <h1 className="display mt-5 animate-rise text-[clamp(3rem,8vw,7.5rem)] [animation-delay:150ms]">{st.title}</h1>
            {st.dek && (
              <p className="mt-6 max-w-[46ch] animate-rise font-serif text-[clamp(1.15rem,1.7vw,1.5rem)] italic leading-snug text-paper/90 [animation-delay:300ms]">
                {st.dek}
              </p>
            )}
            <p className="numeral mt-8 animate-rise text-xs text-paper/70 [animation-delay:420ms]">
              {[date, `${readingMinutes(st)} min read`, `Words & photographs by ${site.name}`].filter(Boolean).join('  ·  ')}
            </p>
          </div>
        </Container>
      </header>

      <div className="py-[clamp(4rem,9vw,8rem)]">
        <StoryBody blocks={st.blocks} />
      </div>

      <Container>
        <div className="mx-auto flex max-w-[36rem] items-center gap-4 border-t border-rule pt-8 text-sm text-ink-3">
          <span aria-hidden className="h-2 w-2 rotate-45 bg-accent" />
          {place && st.destinationId ? (
            <span>
              More from <Link href={`/destinations/${st.destinationId}`} className="link-underline text-ink">{place}</Link>
            </span>
          ) : (
            <Link href="/stories" className="link-underline text-ink">All stories</Link>
          )}
        </div>
      </Container>

      {next && (
        <Container className="pt-[clamp(5rem,10vw,9rem)]">
          <p className="eyebrow mb-8 text-ink-3">Next story</p>
          <StoryCard
            story={next}
            cover={storyCover(next)}
            place={next.destinationId ? placeName(s.destinations, next.destinationId) : null}
            size="feature"
          />
        </Container>
      )}
    </article>
  );
}
