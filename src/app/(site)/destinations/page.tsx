import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getSite } from '@/lib/data';
import { allPhotosOf, childrenOf, coverOf, pad2, ratioOf, visibleTopLevel } from '@/lib/site-helpers';
import { coverSizes } from '@/lib/image-sizes';
import { Container, PageIntro } from '@/components/site/Section';

export const metadata: Metadata = {
  title: 'Destinations',
  description: 'Photographs organised by country and region.',
};

// Alternating editorial rhythm: wide / narrow, with a vertical offset on the narrow column.
const LAYOUT = [
  { col: 'md:col-span-7', width: '56vw', ratio: 'aspect-[4/3]', frame: 4 / 3, offset: '' },
  { col: 'md:col-span-5', width: '40vw', ratio: 'aspect-[4/5]', frame: 4 / 5, offset: 'md:mt-[clamp(4rem,10vw,9rem)]' },
  { col: 'md:col-span-5', width: '40vw', ratio: 'aspect-[4/5]', frame: 4 / 5, offset: '' },
  { col: 'md:col-span-7', width: '56vw', ratio: 'aspect-[4/3]', frame: 4 / 3, offset: 'md:mt-[clamp(4rem,10vw,9rem)]' },
];

export default async function DestinationsPage() {
  const s = await getSite();
  const destinations = visibleTopLevel(s);

  return (
    <>
      <PageIntro eyebrow={`${destinations.length} destinations`} title="Destinations">
        Every trip, gathered by place. Choose a country to see its photographs and the regions within it.
      </PageIntro>

      <Container>
        <ol className="grid gap-x-[clamp(1.5rem,4vw,4rem)] gap-y-[clamp(3.5rem,7vw,6rem)] md:grid-cols-12">
          {destinations.map((d, i) => {
            const l = LAYOUT[i % LAYOUT.length];
            const cover = coverOf(s.destinations, d);
            const count = allPhotosOf(s.destinations, d).length;
            const regions = childrenOf(s.destinations, d.id);
            return (
              <li key={d.id} className={`${l.col} ${l.offset}`} data-reveal>
                <Link href={`/destinations/${d.id}`} className="group block">
                  <div className={`relative overflow-hidden bg-paper-3 ${l.ratio}`}>
                    {cover && (
                      <Image
                        src={cover.src}
                        alt=""
                        fill
                        priority={i < 2}
                        sizes={coverSizes(ratioOf(cover), [
                          ['(min-width: 768px)', l.width, l.frame],
                          [null, '100vw', l.frame],
                        ])}
                        quality={100}
                        className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-out-expo)] group-hover:scale-[1.035]"
                      />
                    )}
                  </div>
                  <div className="mt-5 flex items-start justify-between gap-6">
                    <div>
                      <p className="numeral text-xs text-accent">{pad2(i + 1)}</p>
                      <h2 className="display mt-2 text-[clamp(2.2rem,4vw,3.6rem)] transition-colors group-hover:text-accent-deep">
                        {d.title}
                      </h2>
                      {(d.subtitle || regions.length > 0) && (
                        <p className="mt-2 text-ink-2">
                          {d.subtitle || regions.map((r) => r.title).join(' · ')}
                        </p>
                      )}
                    </div>
                    <p className="numeral mt-1 shrink-0 text-xs text-ink-3">
                      {count} {count === 1 ? 'photo' : 'photos'}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </Container>
    </>
  );
}
