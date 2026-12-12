'use client';

import { useMemo, useState } from 'react';
import Gallery, { type GalleryPhoto } from './Gallery';

/** Gallery with a row of place filters ("All", "Chile", "Colombia" …). */
export default function FilteredGallery({
  photos,
  groups,
  label,
}: {
  photos: (GalleryPhoto & { group: string })[];
  groups: { id: string; title: string }[];
  label: string;
}) {
  const [filter, setFilter] = useState<string>('all');
  const shown = useMemo(() => (filter === 'all' ? photos : photos.filter((p) => p.group === filter)), [photos, filter]);
  const options = [{ id: 'all', title: 'All', count: photos.length }, ...groups.map((g) => ({ ...g, count: photos.filter((p) => p.group === g.id).length }))];

  return (
    <>
      {groups.length > 1 && (
        <div role="tablist" aria-label="Filter by destination" className="mb-10 flex flex-wrap gap-x-7 gap-y-3 border-b border-rule pb-4">
          {options.map((o) => (
            <button
              key={o.id}
              type="button"
              role="tab"
              aria-selected={filter === o.id}
              onClick={() => setFilter(o.id)}
              className={`eyebrow relative pb-1 transition-colors ${filter === o.id ? 'text-ink' : 'text-ink-3 hover:text-ink-2'}`}
            >
              {o.title} <span className="numeral ml-1 text-ink-3">{o.count}</span>
              <span
                aria-hidden
                className={`absolute -bottom-[17px] left-0 h-px bg-ink transition-[width] duration-500 ease-[var(--ease-out-expo)] ${filter === o.id ? 'w-full' : 'w-0'}`}
              />
            </button>
          ))}
        </div>
      )}
      <Gallery key={filter} photos={shown} label={label} />
    </>
  );
}
