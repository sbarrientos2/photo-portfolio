'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Check, Star, Upload } from 'lucide-react';
import type { Destination, Photo } from '@/lib/types';
import { site } from '@/config/site';
import {
  bulkEditPhotos,
  createPhotos,
  relocatePhotos,
  removeDestination,
  removePhotos,
  saveDestination,
  sortPhotos,
} from '@/app/actions';
import { Button, Field, Panel, confirmToast, inputClass, run } from './ui';
import { uploadImages } from './upload';
import PhotoPanel from './PhotoPanel';

const themeTitle = (id: string) => site.themes.find((t) => t.id === id)?.title ?? id;

function Tile({
  photo,
  isCover,
  active,
  selecting,
  checked,
  onClick,
}: {
  photo: Photo;
  isCover: boolean;
  active: boolean;
  selecting: boolean;
  checked: boolean;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: photo.id });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative ${isDragging ? 'z-10 opacity-60' : ''}`}
      {...attributes}
      {...listeners}
    >
      <button
        type="button"
        onClick={onClick}
        className={`group relative block aspect-square w-full overflow-hidden bg-paper-3 outline-offset-2 ${
          active ? 'outline outline-2 outline-ink' : ''
        }`}
        aria-label={photo.caption || 'Photo'}
      >
        <Image src={photo.src} alt="" fill sizes="200px" className="object-cover" draggable={false} />
        <span className="absolute inset-x-0 top-0 flex items-start justify-between p-1.5">
          <span className="flex flex-wrap gap-1">
            {isCover && <span className="bg-ink px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-paper">Cover</span>}
            {photo.themes.map((t) => (
              <span key={t} className="bg-paper/90 px-1.5 py-0.5 text-[10px] text-ink">
                {themeTitle(t)}
              </span>
            ))}
          </span>
          {photo.featured && (
            <span className="bg-paper/90 p-1 text-accent" title="Featured on the home page">
              <Star size={11} fill="currentColor" />
            </span>
          )}
        </span>
        {selecting && (
          <span
            className={`absolute bottom-1.5 right-1.5 flex h-5 w-5 items-center justify-center border ${
              checked ? 'border-ink bg-ink text-paper' : 'border-paper bg-night/30'
            }`}
          >
            {checked && <Check size={12} />}
          </span>
        )}
        {photo.caption && (
          <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-night/70 to-transparent px-2 pb-1.5 pt-6 text-left text-[11px] text-paper">
            {photo.caption}
          </span>
        )}
      </button>
    </li>
  );
}

export default function DestinationEditor({
  destination: d,
  destinations,
  onDeleted,
}: {
  destination: Destination;
  destinations: Destination[];
  onDeleted: () => void;
}) {
  const [form, setForm] = useState({
    title: d.title,
    subtitle: d.subtitle ?? '',
    description: d.description ?? '',
    parentId: d.parentId ?? '',
  });
  const [photos, setPhotos] = useState(d.photos);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selecting, setSelecting] = useState(false);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Server data wins whenever it refreshes after an action.
  const [source, setSource] = useState(d);
  if (d !== source) {
    setSource(d);
    setPhotos(d.photos);
    setForm({ title: d.title, subtitle: d.subtitle ?? '', description: d.description ?? '', parentId: d.parentId ?? '' });
  }

  const dirty =
    form.title !== d.title ||
    form.subtitle !== (d.subtitle ?? '') ||
    form.description !== (d.description ?? '') ||
    form.parentId !== (d.parentId ?? '');

  // A destination can't sit under itself or under one of its own regions.
  const descendants = new Set<string>();
  const walk = (id: string) =>
    destinations.filter((x) => x.parentId === id).forEach((c) => {
      descendants.add(c.id);
      walk(c.id);
    });
  walk(d.id);
  const parentOptions = destinations.filter((x) => x.id !== d.id && !descendants.has(x.id));

  const cover = d.coverImage ?? photos[0]?.src ?? null;
  const active = photos.find((p) => p.id === activeId) ?? null;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function handleSave(e?: React.FormEvent) {
    e?.preventDefault();
    await run(
      saveDestination(d.id, {
        title: form.title,
        subtitle: form.subtitle,
        description: form.description,
        parentId: form.parentId || null,
      }),
      { loading: 'Saving…', success: 'Saved' }
    );
  }

  function handleDelete() {
    confirmToast(
      `Delete “${d.title}”?`,
      `Its ${photos.length} photos will be removed from the site. Regions under it become top-level.`,
      'Delete',
      async () => {
        await run(removeDestination(d.id), { loading: 'Deleting…', success: `“${d.title}” deleted` });
        onDeleted();
      }
    );
  }

  async function handleFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;
    setProgress({ done: 0, total: files.length });
    try {
      const { uploaded, failed, resized } = await uploadImages(files, (done, total) => setProgress({ done, total }));
      if (uploaded.length) {
        await createPhotos(
          d.id,
          uploaded.map((u) => ({ src: u.src, caption: u.caption ?? '', width: u.width, height: u.height, exif: u.exif }))
        );
        toast.success(`${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} added to ${d.title}`);
      }
      if (resized.length)
        toast.info(`${resized.length} photo${resized.length === 1 ? ' was' : 's were'} over 10 MB`, {
          description: `Re-saved at very high quality to fit Cloudinary's limit: ${resized.slice(0, 3).join(', ')}${
            resized.length > 3 ? '…' : ''
          }`,
        });
      if (failed.length) toast.error(`${failed.length} failed`, { description: failed.slice(0, 3).join('\n') });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setProgress(null);
    }
  }

  async function handleDragEnd(e: DragEndEvent) {
    const { active: a, over } = e;
    if (!over || a.id === over.id) return;
    const next = arrayMove(photos, photos.findIndex((p) => p.id === a.id), photos.findIndex((p) => p.id === over.id));
    setPhotos(next);
    try {
      await sortPhotos(d.id, next.map((p) => p.id));
    } catch {
      setPhotos(photos);
      toast.error('Could not save the new order.');
    }
  }

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const ids = [...checked];
  const clearSelection = () => {
    setChecked(new Set());
    setSelecting(false);
  };

  async function bulk(op: Parameters<typeof bulkEditPhotos>[1], label: string) {
    await run(bulkEditPhotos(ids, op), { loading: 'Updating…', success: label });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-ink-3">Destination</p>
          <h1 className="display mt-2 text-5xl">{d.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/destinations/${d.id}`} target="_blank" className="px-3 py-2 text-sm text-ink-2 hover:text-ink">
            View on site ↗
          </Link>
          <Button variant="danger" onClick={handleDelete}>
            Delete
          </Button>
        </div>
      </div>

      <Panel
        title="Details"
        actions={
          <Button variant="primary" size="sm" onClick={() => handleSave()} disabled={!dirty || !form.title.trim()}>
            {dirty ? 'Save changes' : 'Saved'}
          </Button>
        }
      >
        <form onSubmit={handleSave} className="grid gap-5 md:grid-cols-2">
          <Field label="Name">
            <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Part of" hint="Leave empty for a country. Choose a country to make this a region of it.">
            <select className={inputClass} value={form.parentId} onChange={(e) => setForm({ ...form, parentId: e.target.value })}>
              <option value="">— None (top level)</option>
              {parentOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Subtitle" hint="A short line under the name, e.g. “Andes, Patagonia & the Atacama”.">
              <input className={inputClass} value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Introduction" hint="Shown on the destination page. Separate paragraphs with a blank line.">
              <textarea
                rows={5}
                className={`${inputClass} resize-y leading-relaxed`}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </Field>
          </div>
          <button type="submit" hidden />
        </form>
      </Panel>

      <div className={`grid items-start gap-6 ${active ? 'xl:grid-cols-[minmax(0,1fr)_340px]' : ''}`}>
        <Panel
          title={`Photos · ${photos.length}`}
          actions={
            <>
              {photos.length > 0 && (
                <Button variant="ghost" size="sm" onClick={() => (selecting ? clearSelection() : setSelecting(true))}>
                  {selecting ? 'Done' : 'Select'}
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => fileRef.current?.click()} disabled={!!progress}>
                <Upload size={13} />
                {progress ? `Uploading ${progress.done}/${progress.total}` : 'Upload'}
              </Button>
              <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={handleFiles} />
            </>
          }
        >
          {selecting && (
            <div className="-mx-5 -mt-5 mb-5 flex flex-wrap items-center gap-2 border-b border-rule bg-paper-2 px-5 py-2.5 text-sm">
              <span className="mr-2 text-ink-2">{ids.length} selected</span>
              <Button size="sm" variant="ghost" onClick={() => setChecked(new Set(photos.map((p) => p.id)))}>
                All
              </Button>
              <span className="mx-1 h-4 w-px bg-rule" />
              <Button size="sm" disabled={!ids.length} onClick={() => bulk({ featured: true }, 'Featured')}>
                <Star size={12} /> Feature
              </Button>
              <Button size="sm" disabled={!ids.length} onClick={() => bulk({ featured: false }, 'Unfeatured')}>
                Unfeature
              </Button>
              <select
                aria-label="Add a theme to selected photos"
                className="border border-rule bg-paper px-2 py-1 text-xs disabled:opacity-40"
                disabled={!ids.length}
                value=""
                onChange={(e) => e.target.value && bulk({ addTheme: e.target.value }, `Tagged ${themeTitle(e.target.value)}`)}
              >
                <option value="">Add theme…</option>
                {site.themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Remove a theme from selected photos"
                className="border border-rule bg-paper px-2 py-1 text-xs disabled:opacity-40"
                disabled={!ids.length}
                value=""
                onChange={(e) => e.target.value && bulk({ removeTheme: e.target.value }, `Removed ${themeTitle(e.target.value)}`)}
              >
                <option value="">Remove theme…</option>
                {site.themes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
              <select
                aria-label="Move selected photos"
                className="border border-rule bg-paper px-2 py-1 text-xs disabled:opacity-40"
                disabled={!ids.length}
                value=""
                onChange={async (e) => {
                  const to = e.target.value;
                  if (!to) return;
                  await run(relocatePhotos(ids, to), {
                    loading: 'Moving…',
                    success: `Moved to ${destinations.find((x) => x.id === to)?.title}`,
                  });
                  clearSelection();
                }}
              >
                <option value="">Move to…</option>
                {destinations
                  .filter((x) => x.id !== d.id)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.title}
                    </option>
                  ))}
              </select>
              <Button
                size="sm"
                variant="danger"
                className="ml-auto"
                disabled={!ids.length}
                onClick={() =>
                  confirmToast(`Delete ${ids.length} photos?`, 'They will be removed from the site.', 'Delete', async () => {
                    await run(removePhotos(ids), { loading: 'Deleting…', success: 'Deleted' });
                    clearSelection();
                    setActiveId(null);
                  })
                }
              >
                Delete
              </Button>
            </div>
          )}

          {photos.length === 0 ? (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex w-full flex-col items-center justify-center gap-2 border border-dashed border-rule py-20 text-ink-3 hover:border-ink-3 hover:text-ink-2"
            >
              <Upload size={20} />
              <span className="text-sm">Upload photos from {d.title}</span>
              <span className="text-xs">JPEG exports around 3000–4000px on the long side work best.</span>
            </button>
          ) : (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={photos.map((p) => p.id)} strategy={rectSortingStrategy}>
                <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 2xl:grid-cols-6">
                  {photos.map((p) => (
                    <Tile
                      key={p.id}
                      photo={p}
                      isCover={p.src === cover}
                      active={p.id === activeId}
                      selecting={selecting}
                      checked={checked.has(p.id)}
                      onClick={() => (selecting ? toggle(p.id) : setActiveId(p.id === activeId ? null : p.id))}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}
          {photos.length > 0 && (
            <p className="mt-4 text-xs text-ink-3">
              Drag to reorder. Click a photo to caption it, tag it or make it the cover. ★ marks photos featured on the home page.
            </p>
          )}
        </Panel>

        {active && (
          <PhotoPanel
            key={active.id}
            photo={active}
            isCover={active.src === cover}
            destinationId={d.id}
            destinations={destinations}
            onClose={() => setActiveId(null)}
          />
        )}
      </div>
    </div>
  );
}
