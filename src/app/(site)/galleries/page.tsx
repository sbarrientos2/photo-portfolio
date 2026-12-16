import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { getSite } from '@/lib/data';
import { ratioOf, themesWithPhotos } from '@/lib/site-helpers';
import { coverSizes } from '@/lib/image-sizes';
import { Container, PageIntro } from '@/components/site/Section';

export const metadata: Metadata = {
  title: 'Galleries',
  description: 'Photographs gathered by subject: landscapes, wildlife, people and culture.',
};

export default async function GalleriesPage() {
  const s = await getSite();
  const themes = themesWithPhotos(s);

  return (
    <>
      <PageIntro eyebrow="Galleries" title="By subject">
        The same journeys, seen another way: photographs grouped by what they show rather than where they were taken.
      </PageIntro>
      <Container>
        {themes.length === 0 ? (
          <p className="border-t border-rule py-16 font-serif text-2xl italic text-ink-3">Galleries are being curated.</p>
        ) : (
          <ul className="space-y-[clamp(4rem,8vw,7rem)]">
            {themes.map((t, i) => (
              <li key={t.id} data-reveal>
                <Link href={`/galleries/${t.id}`} className="group grid items-end gap-8 md:grid-cols-12">
                  <div className={`relative aspect-[16/10] overflow-hidden bg-paper-3 md:col-span-8 ${i % 2 ? 'md:order-2 md:col-start-5' : ''}`}>
                    <Image
                      src={t.photos[0].src}
                      alt=""
                      fill
                      sizes={coverSizes(ratioOf(t.photos[0]), [
                        ['(min-width: 768px)', '66vw', 16 / 10],
                        [null, '100vw', 16 / 10],
                      ])}
                      quality={100}
                      className="object-cover transition-transform duration-[1.6s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className={`md:col-span-4 ${i % 2 ? 'md:order-1 md:col-start-1 md:row-start-1' : ''}`}>
                    <p className="numeral text-xs text-ink-3">{t.photos.length} photographs</p>
                    <h2 className="display mt-3 text-[clamp(2.4rem,4.4vw,4rem)] transition-colors group-hover:text-accent-deep">{t.title}</h2>
                    <p className="mt-3 max-w-[34ch] text-lg leading-relaxed text-ink-2">{t.blurb}</p>
                    <p className="eyebrow link-underline mt-6 inline-block pb-1">View gallery →</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
