import Image from 'next/image';
import Link from 'next/link';
import type { Metadata } from 'next';
import { site } from '@/config/site';
import { getSite } from '@/lib/data';
import { allPhotos, featuredPhotos, visibleTopLevel } from '@/lib/site-helpers';
import { Container } from '@/components/site/Section';

export const metadata: Metadata = {
  title: 'About',
  description: `About ${site.name}, ${site.tagline.toLowerCase()}.`,
};

export default async function AboutPage() {
  const s = await getSite();
  const portrait = site.about.portrait || featuredPhotos(s).find((p) => (p.height ?? 0) > (p.width ?? 1))?.src || featuredPhotos(s)[0]?.src;
  const destinations = visibleTopLevel(s);
  const { email, instagram } = site.contact;

  return (
    <Container className="pt-[calc(var(--header-h)+clamp(3.5rem,8vw,7rem))]">
      <div className="grid gap-[clamp(3rem,6vw,6rem)] md:grid-cols-12">
        <div className="md:col-span-5">
          <div className="md:sticky md:top-[calc(var(--header-h)+2rem)]">
            {portrait && (
              <div className="relative aspect-[4/5] animate-fade overflow-hidden bg-paper-3">
                <Image src={portrait} alt={site.name} fill priority sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-6 md:col-start-7">
          <p className="eyebrow animate-rise text-ink-3">About</p>
          <h1 className="display mt-5 animate-rise text-[clamp(3rem,7vw,6.5rem)] [animation-delay:120ms]">
            Behind the lens
          </h1>

          <div className="prose-story mt-12 animate-rise [animation-delay:240ms]">
            {site.about.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>

          <dl className="mt-16 grid gap-10 border-t border-rule pt-10 sm:grid-cols-2" data-reveal>
            <div>
              <dt className="eyebrow text-ink-3">What I photograph</dt>
              <dd className="mt-4 space-y-1.5 text-ink-2">
                {site.about.focus.map((f) => (
                  <p key={f}>{f}</p>
                ))}
              </dd>
            </div>
            {destinations.length > 0 && (
              <div>
                <dt className="eyebrow text-ink-3">Where so far</dt>
                <dd className="mt-4 space-y-1.5">
                  {destinations.map((d) => (
                    <p key={d.id}>
                      <Link href={`/destinations/${d.id}`} className="link-underline text-ink-2 hover:text-ink">
                        {d.title}
                      </Link>
                    </p>
                  ))}
                  <p className="numeral pt-2 text-xs text-ink-3">{allPhotos(s).length} photographs in the archive</p>
                </dd>
              </div>
            )}
          </dl>

          <section className="mt-16 border-t border-rule pt-10" data-reveal aria-labelledby="contact">
            <h2 id="contact" className="display text-[clamp(2rem,3.4vw,3rem)]">Get in touch</h2>
            <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-ink-2">
              For prints, licensing or collaborations, I’d love to hear from you.
            </p>
            {(email || instagram) && (
              <div className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
                {email && (
                  <a href={`mailto:${email}`} className="display link-underline text-[1.6rem]">
                    {email}
                  </a>
                )}
                {instagram && (
                  <a
                    href={`https://instagram.com/${instagram}`}
                    className="display link-underline text-[1.6rem]"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    @{instagram}
                  </a>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}
