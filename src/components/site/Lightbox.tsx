'use client';

import Image from 'next/image';
import { useCallback, useEffect, useRef, useState } from 'react';
import imageLoader from '@/lib/image-loader';
import { pad2 } from '@/lib/site-helpers';
import type { GalleryPhoto } from './Gallery';

interface Props {
  photos: GalleryPhoto[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}

export default function Lightbox({ photos, index, onIndex, onClose }: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const photo = photos[index];
  const count = photos.length;

  const go = useCallback((delta: number) => onIndex((index + delta + count) % count), [index, count, onIndex]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go, onClose]);

  // Warm the cache for the neighbours so arrowing through feels instant.
  useEffect(() => {
    if (count < 2) return;
    for (const p of [photos[(index + 1) % count], photos[(index - 1 + count) % count]]) {
      const img = new window.Image();
      img.src = imageLoader({ src: p.src, width: 1920 });
    }
  }, [index, photos, count]);

  if (!photo) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      className="fixed inset-0 z-[60] flex flex-col bg-night text-paper animate-fade [animation-duration:400ms]"
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x;
        const dy = e.changedTouches[0].clientY - touch.current.y;
        touch.current = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) onClose();
      }}
    >
      <div className="flex h-16 shrink-0 items-center justify-between px-[var(--gutter)]">
        <p className="numeral text-xs text-mist" aria-live="polite">
          {pad2(index + 1)} <span className="text-paper/30">/</span> {pad2(count)}
        </p>
        <button ref={closeRef} type="button" onClick={onClose} className="eyebrow -mr-2 p-2 text-paper/80 hover:text-paper">
          Close ✕
        </button>
      </div>

      <div className="relative min-h-0 flex-1 px-[var(--gutter)]">
        <div className="relative h-full w-full">
          <Image
            key={photo.src}
            src={photo.src}
            alt={photo.caption || photo.place || 'Photograph'}
            fill
            sizes="100vw"
            priority
            onLoad={() => setLoaded(photo.src)}
            className={`object-contain transition-opacity duration-500 ${loaded === photo.src ? 'opacity-100' : 'opacity-0'}`}
          />
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => go(-1)}
              className="group absolute inset-y-0 left-0 hidden w-1/4 cursor-w-resize items-center justify-start pl-[var(--gutter)] md:flex"
            >
              <span className="text-3xl font-light text-paper/0 transition-colors group-hover:text-paper/80">←</span>
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => go(1)}
              className="group absolute inset-y-0 right-0 hidden w-1/4 cursor-e-resize items-center justify-end pr-[var(--gutter)] md:flex"
            >
              <span className="text-3xl font-light text-paper/0 transition-colors group-hover:text-paper/80">→</span>
            </button>
          </>
        )}
      </div>

      <div className="flex min-h-20 shrink-0 items-center justify-between gap-6 px-[var(--gutter)] py-4">
        <div className="min-w-0">
          {photo.caption && <p className="truncate font-serif text-lg italic text-paper/90">{photo.caption}</p>}
          {photo.place && <p className="eyebrow mt-1 text-mist">{photo.place}</p>}
        </div>
        {count > 1 && (
          <div className="flex shrink-0 gap-1 md:hidden">
            <button type="button" aria-label="Previous photo" onClick={() => go(-1)} className="p-3 text-xl">
              ←
            </button>
            <button type="button" aria-label="Next photo" onClick={() => go(1)} className="p-3 text-xl">
              →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
