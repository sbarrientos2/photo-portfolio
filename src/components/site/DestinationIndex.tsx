'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { coverSizes } from '@/lib/image-sizes';
import { pad2 } from '@/lib/site-helpers';

export interface DestinationRow {
  id: string;
  title: string;
  detail: string | null;
  count: number;
  /** `ratio` = width / height of the cover photo. */
  cover: { src: string; ratio: number; alt: string } | null;
}

/**
 * An editorial index of destinations. On wide screens a large preview
 * follows whichever row is hovered or focused; on phones each row carries
 * its own thumbnail.
 */
export default function DestinationIndex({ rows }: { rows: DestinationRow[] }) {
  const [active, setActive] = useState(0);

  return (
    <div className="grid gap-x-[clamp(2rem,5vw,6rem)] lg:grid-cols-12">
      <ol className="border-t border-rule lg:col-span-7">
        {rows.map((row, i) => (
          <li key={row.id} className="border-b border-rule">
            <Link
              href={`/destinations/${row.id}`}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group grid grid-cols-[2.25rem_1fr_auto] items-center gap-x-4 py-5 md:grid-cols-[3rem_1fr_auto] md:py-7"
            >
              <span
                className={`numeral text-xs transition-colors duration-300 ${
                  active === i ? 'text-accent' : 'text-ink-3'
                }`}
              >
                {pad2(i + 1)}
              </span>
              <span className="min-w-0">
                <span
                  className={`display block text-[clamp(2.1rem,4.6vw,4rem)] transition-[color,transform] duration-500 ease-[var(--ease-out-expo)] lg:group-hover:translate-x-2 ${
                    active === i ? 'text-ink' : 'text-ink lg:text-ink-2'
                  }`}
                >
                  {row.title}
                </span>
                {row.detail && <span className="mt-2 block truncate text-sm text-ink-3">{row.detail}</span>}
              </span>
              <span className="flex items-center gap-4">
                <span className="numeral hidden text-xs text-ink-3 sm:inline">
                  {row.count} {row.count === 1 ? 'photo' : 'photos'}
                </span>
                {row.cover && (
                  <span className="relative block h-16 w-12 overflow-hidden bg-paper-3 lg:hidden">
                    <Image src={row.cover.src} alt="" fill sizes={coverSizes(row.cover.ratio, [[null, '48px', 1]])} className="object-cover" />
                  </span>
                )}
                <span
                  aria-hidden
                  className="hidden text-xl text-ink-3 transition-[transform,color] duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1 group-hover:text-accent lg:inline"
                >
                  →
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="hidden lg:col-span-5 lg:block">
        <div className="sticky top-[calc(var(--header-h)+2rem)] aspect-[4/5] w-full overflow-hidden bg-paper-3">
          {rows.map((row, i) =>
            row.cover ? (
              <Image
                key={row.id}
                src={row.cover.src}
                alt={row.cover.alt}
                fill
                sizes={coverSizes(row.cover.ratio, [
                  ['(min-width: 1024px)', '38vw', 4 / 5],
                  [null, '1px', 4 / 5],
                ])}
                quality={100}
                className={`object-cover transition-[opacity,transform] duration-[900ms] ease-[var(--ease-out-expo)] ${
                  active === i ? 'scale-100 opacity-100' : 'scale-[1.04] opacity-0'
                }`}
              />
            ) : null
          )}
          <p className="eyebrow absolute bottom-4 left-4 bg-paper px-2.5 py-1.5 text-ink">
            {rows[active]?.title}
          </p>
        </div>
      </div>
    </div>
  );
}
