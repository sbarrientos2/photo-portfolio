'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { Destination, StoryImage } from '@/lib/types';
import { displayCaption } from '@/lib/site-helpers';
import { Button } from './ui';

/**
 * Choose photos from the library for a story. Photos are uploaded to
 * destinations first, so every story image lives somewhere in the archive.
 */
export default function PhotoPicker({
  destinations,
  initialDestination,
  max,
  onPick,
  onClose,
}: {
  destinations: Destination[];
  initialDestination: string | null;
  max: number;
  onPick: (images: StoryImage[]) => void;
  onClose: () => void;
}) {
  const withPhotos = destinations.filter((d) => d.photos.length > 0);
  const [tab, setTab] = useState(
    initialDestination && withPhotos.some((d) => d.id === initialDestination) ? initialDestination : withPhotos[0]?.id
  );
  const [picked, setPicked] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  const all = withPhotos.flatMap((d) => d.photos);
  const current = withPhotos.find((d) => d.id === tab);

  function toggle(id: string) {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (max === 1) return [id];
      return prev.length < max ? [...prev, id] : prev;
    });
  }

  function confirm() {
    const images = picked
      .map((id) => all.find((p) => p.id === id))
      .filter((p) => !!p)
      .map((p) => ({ src: p.src, width: p.width, height: p.height, caption: displayCaption(p.caption) }));
    onPick(images);
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && onClose()}
      className="m-auto h-[85vh] w-[min(1100px,94vw)] max-w-none bg-paper p-0 text-ink backdrop:bg-night/60"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-rule px-5 py-3">
          <h2 className="text-sm font-medium">
            Choose {max === 1 ? 'a photo' : `up to ${max} photos`}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-1 text-ink-3 hover:text-ink">
            <X size={16} />
          </button>
        </div>
        <div className="flex gap-1 overflow-x-auto border-b border-rule px-3">
          {withPhotos.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setTab(d.id)}
              className={`whitespace-nowrap border-b-2 px-3 py-2.5 text-sm ${
                tab === d.id ? 'border-ink text-ink' : 'border-transparent text-ink-3 hover:text-ink'
              }`}
            >
              {d.title} <span className="numeral text-xs text-ink-3">{d.photos.length}</span>
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {!current ? (
            <p className="p-10 text-center text-ink-3">Upload photos to a destination first.</p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
              {current.photos.map((p) => {
                const n = picked.indexOf(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => toggle(p.id)}
                      onDoubleClick={() => max === 1 && onPick([{ src: p.src, width: p.width, height: p.height, caption: displayCaption(p.caption) }])}
                      aria-pressed={n >= 0}
                      className={`relative block aspect-square w-full overflow-hidden bg-paper-3 ${n >= 0 ? 'outline outline-2 outline-offset-2 outline-ink' : ''}`}
                    >
                      <Image src={p.src} alt="" fill sizes="180px" className="object-cover" />
                      {n >= 0 && (
                        <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center bg-ink text-xs text-paper">
                          {max === 1 ? <Check size={13} /> : n + 1}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-rule px-5 py-3">
          <span className="text-sm text-ink-3">{picked.length ? `${picked.length} selected` : 'Nothing selected'}</span>
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="primary" disabled={!picked.length} onClick={confirm}>
              Use {picked.length > 1 ? `${picked.length} photos` : 'photo'}
            </Button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
