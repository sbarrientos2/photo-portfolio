'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { DRIFT, heroSizes } from '@/lib/image-sizes';
import { pad2 } from '@/lib/site-helpers';

export interface HeroSlide {
  src: string;
  /** Width / height of the photo. */
  ratio: number;
  place: string;
  caption: string | null;
  href: string;
}

const DURATION = 7000;

export default function HeroSlideshow({ slides, eyebrow }: { slides: HeroSlide[]; eyebrow: string }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (count < 2 || paused) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % count), DURATION);
    return () => window.clearTimeout(t);
  }, [active, count, paused]);

  if (count === 0) return null;
  const slide = slides[active];

  return (
    <section
      className="relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-night text-paper"
      aria-roledescription="carousel"
      aria-label="Selected photographs"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((s, i) => (
        <div
          key={s.src}
          aria-hidden={i !== active}
          className={`absolute inset-0 transition-opacity duration-[1600ms] ease-[var(--ease-out-quart)] ${
            i === active ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <Image
            src={s.src}
            alt={s.caption || s.place}
            fill
            priority={i === 0}
            sizes={heroSizes(s.ratio, 100, 560, DRIFT)}
            quality={100}
            className="object-cover"
            style={i === active ? { animation: `drift ${DURATION + 1600}ms linear both` } : undefined}
          />
        </div>
      ))}

      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/75 via-night/10 to-night/20" />

      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1600px] flex-col gap-10 px-[var(--gutter)] pb-[clamp(2rem,5vw,3.5rem)] md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <p className="eyebrow animate-rise text-paper/80 [animation-delay:200ms]">{eyebrow}</p>
          <Link href={slide.href} className="group mt-4 block" key={slide.src}>
            <h1 className="display animate-rise text-[clamp(3.4rem,10vw,9.5rem)] [animation-delay:350ms]">
              {slide.place}
            </h1>
            <p className="mt-4 flex animate-rise items-center gap-3 font-serif text-lg italic text-paper/85 [animation-delay:500ms]">
              {slide.caption && <span>{slide.caption}</span>}
              <span className="eyebrow not-italic text-paper/70 transition-colors group-hover:text-paper">
                View destination →
              </span>
            </p>
          </Link>
        </div>

        {count > 1 && (
          <div className="flex items-center gap-5" role="group" aria-label="Choose slide">
            <span className="numeral text-xs text-paper/70">
              {pad2(active + 1)} / {pad2(count)}
            </span>
            <div className="flex gap-2">
              {slides.map((s, i) => (
                <button
                  key={s.src}
                  type="button"
                  aria-label={`Show ${s.place}`}
                  aria-current={i === active}
                  onClick={() => setActive(i)}
                  className="group relative h-6 w-8 md:w-12"
                >
                  <span className="absolute inset-x-0 top-1/2 h-px bg-paper/30" />
                  <span
                    key={i === active ? `on-${active}-${paused}` : 'off'}
                    className="absolute left-0 top-1/2 h-px origin-left bg-paper"
                    style={
                      i === active
                        ? paused
                          ? { width: '100%' }
                          : { width: '100%', animation: `grow ${DURATION}ms linear both` }
                        : { width: i < active ? '100%' : '0%', opacity: i < active ? 0.6 : 1 }
                    }
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <style>{`@keyframes grow { from { transform: scaleX(0) } to { transform: scaleX(1) } }`}</style>
    </section>
  );
}
