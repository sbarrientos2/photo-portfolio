'use client';

import Image from 'next/image';
import { exposureText, formatDay, gearText } from '@/lib/exif';
import { useState } from 'react';
import { Star, X } from 'lucide-react';
import type { Destination, Photo } from '@/lib/types';
import { site } from '@/config/site';
import { displayCaption } from '@/lib/site-helpers';
import { relocatePhotos, removePhotos, savePhoto, setCover } from '@/app/actions';
import { Button, Field, confirmToast, inputClass, run } from './ui';

export default function PhotoPanel({
  photo,
  isCover,
  destinationId,
  destinations,
  onClose,
}: {
  photo: Photo;
  isCover: boolean;
  destinationId: string;
  destinations: Destination[];
  onClose: () => void;
}) {
  const initial = {
    caption: photo.caption ?? '',
    description: photo.description ?? '',
    themes: photo.themes,
    featured: photo.featured,
  };
  const [form, setForm] = useState(initial);

  // Pick up server-side changes (e.g. a bulk edit) to the photo being shown.
  const [source, setSource] = useState(photo);
  if (photo !== source) {
    setSource(photo);
    setForm(initial);
  }

  const dirty =
    form.caption !== initial.caption ||
    form.description !== initial.description ||
    form.featured !== initial.featured ||
    form.themes.join() !== initial.themes.join();

  const hiddenCaption = form.caption.trim() && !displayCaption(form.caption);

  async function save() {
    await run(savePhoto(photo.id, form), { loading: 'Saving…', success: 'Photo saved' });
  }

  return (
    <aside
      className="border border-rule bg-paper xl:sticky xl:top-20"
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && dirty) save();
      }}
    >
      <div className="flex items-center justify-between border-b border-rule px-4 py-3">
        <h2 className="text-sm font-medium">Photo</h2>
        <button type="button" onClick={onClose} aria-label="Close photo details" className="p-1 text-ink-3 hover:text-ink">
          <X size={16} />
        </button>
      </div>
      <div className="relative aspect-[4/3] bg-paper-3">
        <Image src={photo.src} alt="" fill sizes="340px" className="object-contain" />
      </div>
      {photo.exif && (gearText(photo.exif) || exposureText(photo.exif)) && (
        <div className="border-b border-rule px-4 py-3 text-xs leading-relaxed text-ink-3">
          <p>{gearText(photo.exif)}</p>
          <p className="numeral">
            {[exposureText(photo.exif), photo.exif.takenAt && formatDay(photo.exif.takenAt)].filter(Boolean).join(' · ')}
          </p>
        </div>
      )}
      <div className="space-y-5 p-4">
        <Field
          label="Caption"
          hint={hiddenCaption ? 'Looks like a camera filename, so it stays hidden on the site.' : 'Shown in the gallery and the photo viewer.'}
        >
          <input
            className={inputClass}
            value={form.caption}
            placeholder="e.g. First light over Valle Nevado"
            onChange={(e) => setForm({ ...form, caption: e.target.value })}
          />
        </Field>
        <Field label="Notes" hint="Private for now: location, story, settings.">
          <textarea
            rows={3}
            className={`${inputClass} resize-y`}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </Field>

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-[0.12em] text-ink-3">Galleries</span>
          <div className="flex flex-wrap gap-2">
            {site.themes.map((t) => {
              const on = form.themes.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setForm({ ...form, themes: on ? form.themes.filter((x) => x !== t.id) : [...form.themes, t.id] })
                  }
                  className={`border px-2.5 py-1 text-xs transition-colors ${
                    on ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-2 hover:border-ink-3'
                  }`}
                >
                  {t.title}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={form.featured}
            onChange={(e) => setForm({ ...form, featured: e.target.checked })}
            className="h-4 w-4 accent-[var(--color-ink)]"
          />
          <span className="flex items-center gap-1.5">
            <Star size={13} className="text-accent" /> Feature on the home page
          </span>
        </label>

        <Button variant="primary" className="w-full" disabled={!dirty} onClick={save}>
          {dirty ? 'Save photo' : 'Saved'}
        </Button>

        <div className="space-y-3 border-t border-rule pt-4">
          <Button
            className="w-full"
            disabled={isCover}
            onClick={() => run(setCover(destinationId, photo.src), { loading: 'Updating…', success: 'Cover updated' })}
          >
            {isCover ? 'This is the cover photo' : 'Use as cover photo'}
          </Button>
          <select
            aria-label="Move this photo to another destination"
            className={`${inputClass} text-sm`}
            value=""
            onChange={async (e) => {
              const to = e.target.value;
              if (!to) return;
              await run(relocatePhotos([photo.id], to), {
                loading: 'Moving…',
                success: `Moved to ${destinations.find((x) => x.id === to)?.title}`,
              });
              onClose();
            }}
          >
            <option value="">Move to another destination…</option>
            {destinations
              .filter((x) => x.id !== destinationId)
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.title}
                </option>
              ))}
          </select>
          <Button
            variant="danger"
            className="w-full"
            onClick={() =>
              confirmToast('Delete this photo?', 'It will be removed from the site.', 'Delete', async () => {
                await run(removePhotos([photo.id]), { loading: 'Deleting…', success: 'Photo deleted' });
                onClose();
              })
            }
          >
            Delete photo
          </Button>
        </div>
      </div>
    </aside>
  );
}
