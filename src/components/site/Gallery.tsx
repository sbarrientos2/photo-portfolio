'use client';

import Image from 'next/image';
import { useState } from 'react';
import { justifiedSizes } from '@/lib/image-sizes';
import { ratioOf } from '@/lib/site-helpers';
import Lightbox from './Lightbox';
import type { PhotoExif } from '@/lib/types';

export interface GalleryPhoto {
  id: string;
  src: string;
  width: number | null;
  height: number | null;
  caption: string | null;
  place: string | null;
  exif?: PhotoExif | null;
}

/**
 * Justified rows: every photo keeps its true proportions and rows fill the
 * width edge to edge. Clicking opens the full-screen viewer.
 */
export default function Gallery({ photos, label }: { photos: GalleryPhoto[]; label?: string }) {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <>
      <ul className="justified" aria-label={label}>
        {photos.map((p, i) => (
          <li key={p.id} style={{ '--ar': ratioOf(p).toFixed(4) } as React.CSSProperties} data-reveal>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="group relative block w-full overflow-hidden bg-paper-3"
              style={{ aspectRatio: ratioOf(p) }}
              aria-label={`Open photo ${i + 1}${p.caption ? `: ${p.caption}` : ''}`}
            >
              <Image
                src={p.src}
                alt={p.caption || p.place || ''}
                fill
                sizes={justifiedSizes(ratioOf(p))}
                quality={100}
                className="object-cover transition-[transform,filter] duration-[1.2s] ease-[var(--ease-out-expo)] group-hover:scale-[1.025]"
              />
              {p.caption && (
                <span className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-1 bg-gradient-to-t from-night/70 to-transparent px-4 pb-3 pt-10 text-left font-serif text-[0.95rem] italic text-paper opacity-0 transition-[opacity,transform] duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <Lightbox photos={photos} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />
      )}
    </>
  );
}
