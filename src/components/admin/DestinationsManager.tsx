'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus } from 'lucide-react';
import type { Destination } from '@/lib/types';
import { backfillDimensions, backfillExif, createDestination, sortDestinations } from '@/app/actions';
import { Button, inputClass, run } from './ui';
import DestinationEditor from './DestinationEditor';

function SortableRow({
  d,
  depth,
  count,
  selected,
  onSelect,
}: {
  d: Destination;
  depth: number;
  count: number;
  selected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: d.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`group flex items-center gap-1 ${isDragging ? 'z-10 opacity-70' : ''}`}
    >
      <button
        type="button"
        aria-label={`Reorder ${d.title}`}
        className="cursor-grab p-1 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical size={14} />
      </button>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? 'true' : undefined}
        className={`flex min-w-0 flex-1 items-center justify-between gap-3 px-2.5 py-2 text-left text-sm transition-colors ${
          selected ? 'bg-ink text-paper' : 'hover:bg-paper-3'
        }`}
        style={{ paddingLeft: `${0.625 + depth * 1}rem` }}
      >
        <span className="truncate">
          {depth > 0 && <span className={selected ? 'text-paper/60' : 'text-ink-3'}>↳ </span>}
          {d.title}
        </span>
        <span className={`numeral text-xs ${selected ? 'text-paper/70' : 'text-ink-3'}`}>{count}</span>
      </button>
    </li>
  );
}

/** Countries in their saved order, each followed by its regions, so the list reads as a tree. */
function treeOrder(list: Destination[]): Destination[] {
  const ids = new Set(list.map((d) => d.id));
  const out: Destination[] = [];
  const add = (d: Destination, guard: number) => {
    out.push(d);
    if (guard > 4) return;
    list.filter((c) => c.parentId === d.id).forEach((c) => add(c, guard + 1));
  };
  list.filter((d) => !d.parentId || !ids.has(d.parentId)).forEach((d) => add(d, 0));
  return out;
}

export default function DestinationsManager({
  destinations: initial,
  missingDimensions,
  missingExif,
}: {
  destinations: Destination[];
  missingDimensions: number;
  missingExif: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [destinations, setDestinations] = useState(() => treeOrder(initial));
  const [selectedId, setSelectedId] = useState<string | null>(params.get('d') ?? initial[0]?.id ?? null);
  const [newTitle, setNewTitle] = useState('');
  const [fixing, setFixing] = useState(false);

  // Server data wins whenever it refreshes after an action.
  const [source, setSource] = useState(initial);
  if (initial !== source) {
    setSource(initial);
    setDestinations(treeOrder(initial));
  }

  const select = (id: string | null) => {
    setSelectedId(id);
    const url = id ? `/admin?d=${encodeURIComponent(id)}` : '/admin';
    router.replace(url, { scroll: false });
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const depthOf = useMemo(() => {
    const byId = new Map(destinations.map((d) => [d.id, d]));
    return (d: Destination) => {
      let depth = 0;
      let p = d.parentId ? byId.get(d.parentId) : undefined;
      while (p && depth < 4) {
        depth++;
        p = p.parentId ? byId.get(p.parentId) : undefined;
      }
      return depth;
    };
  }, [destinations]);

  const selected = destinations.find((d) => d.id === selectedId) ?? null;

  async function handleDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = destinations.findIndex((d) => d.id === active.id);
    const to = destinations.findIndex((d) => d.id === over.id);
    const next = treeOrder(arrayMove(destinations, from, to));
    setDestinations(next);
    try {
      await sortDestinations(next.map((d) => d.id));
    } catch {
      setDestinations(destinations);
      toast.error('Could not save the new order.');
    }
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const id = await run(createDestination(title, null), {
      loading: 'Creating…',
      success: `“${title}” created`,
    });
    setNewTitle('');
    select(id);
  }

  async function handleBackfill() {
    setFixing(true);
    try {
      if (missingDimensions > 0) {
        const { fixed, failed } = await run(backfillDimensions(), {
          loading: 'Reading photo sizes from Cloudinary…',
          success: 'Photo sizes updated',
        });
        if (failed) toast.warning(`${fixed} fixed, ${failed} could not be read.`);
      }
      if (missingExif > 0) {
        const { read, failed } = await run(backfillExif(), {
          loading: 'Reading camera details from your photos…',
          success: 'Camera details added',
        });
        if (failed) toast.warning(`${read} read, ${failed} could not be read. Try again later.`);
      }
    } finally {
      setFixing(false);
    }
  }

  const totalPhotos = destinations.reduce((n, d) => n + d.photos.length, 0);

  return (
    <div className="space-y-6">
      {(missingDimensions > 0 || missingExif > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-4 border border-accent/40 bg-accent/5 px-5 py-3 text-sm">
          {missingDimensions > 0 ? (
            <p>
              <strong className="font-medium">{missingDimensions} photos</strong> were uploaded before sizes were
              recorded. Galleries lay out best once their proportions are known.
            </p>
          ) : (
            <p>
              <strong className="font-medium">
                {missingExif} photo{missingExif === 1 ? '' : 's'}
              </strong>{' '}
              {missingExif === 1 ? 'was' : 'were'} uploaded before camera details were recorded. Read the lens and
              settings from the files so they can show in the photo viewer.
            </p>
          )}
          <Button variant="primary" size="sm" onClick={handleBackfill} disabled={fixing}>
            {fixing ? 'Working…' : 'Fix now'}
          </Button>
        </div>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="border border-rule bg-paper lg:sticky lg:top-20">
          <div className="flex items-baseline justify-between border-b border-rule px-4 py-3">
            <h2 className="text-sm font-medium">Destinations</h2>
            <span className="numeral text-xs text-ink-3">{totalPhotos} photos</span>
          </div>
          <div className="p-2">
            {destinations.length === 0 ? (
              <p className="px-2 py-6 text-sm text-ink-3">Add your first destination below, then upload photos to it.</p>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={destinations.map((d) => d.id)} strategy={verticalListSortingStrategy}>
                  <ul className="space-y-0.5">
                    {destinations.map((d) => (
                      <SortableRow
                        key={d.id}
                        d={d}
                        depth={depthOf(d)}
                        count={d.photos.length}
                        selected={d.id === selectedId}
                        onSelect={() => select(d.id)}
                      />
                    ))}
                  </ul>
                </SortableContext>
              </DndContext>
            )}
          </div>
          <form onSubmit={handleCreate} className="flex gap-2 border-t border-rule p-3">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="New destination"
              aria-label="New destination name"
              className={`${inputClass} py-1.5 text-sm`}
            />
            <Button type="submit" variant="primary" size="sm" aria-label="Add destination" disabled={!newTitle.trim()}>
              <Plus size={14} />
            </Button>
          </form>
          <p className="border-t border-rule px-4 py-3 text-xs leading-relaxed text-ink-3">
            Drag to set the order on the site. Make a place a region (Lombok → Indonesia) by choosing its parent.
          </p>
        </aside>

        {selected ? (
          <DestinationEditor
            key={selected.id}
            destination={selected}
            destinations={destinations}
            onDeleted={() => select(destinations.find((d) => d.id !== selected.id)?.id ?? null)}
          />
        ) : (
          <div className="border border-dashed border-rule p-16 text-center text-ink-3">Choose a destination to edit.</div>
        )}
      </div>
    </div>
  );
}
