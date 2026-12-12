'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Image as ImageIcon, Images, Trash2, Type } from 'lucide-react';
import type { Destination, Story, StoryBlock, StoryImage } from '@/lib/types';
import { removeStory, saveStory } from '@/app/actions';
import { readingMinutes } from '@/lib/site-helpers';
import { Button, Field, Panel, confirmToast, inputClass, run } from './ui';
import PhotoPicker from './PhotoPicker';

type Draft = Omit<Story, 'id' | 'sortOrder'>;
type PickerTarget =
  | { kind: 'cover' }
  | { kind: 'new-photo' }
  | { kind: 'new-row' }
  | { kind: 'replace'; blockId: string }
  | { kind: 'row-add'; blockId: string; room: number };

const uid = () => Math.random().toString(36).slice(2, 10);

function toDraft(s: Story): Draft {
  return {
    title: s.title,
    dek: s.dek,
    destinationId: s.destinationId,
    coverImage: s.coverImage,
    coverWidth: s.coverWidth,
    coverHeight: s.coverHeight,
    blocks: s.blocks,
    published: s.published,
    publishedAt: s.publishedAt,
  };
}

function AutoTextarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      ref={(el) => {
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight + 2}px`;
      }}
      onInput={(e) => {
        const el = e.currentTarget;
        el.style.height = 'auto';
        el.style.height = `${el.scrollHeight + 2}px`;
      }}
    />
  );
}

export default function StoryEditor({ story, destinations }: { story: Story; destinations: Destination[] }) {
  const router = useRouter();
  const [saved, setSaved] = useState(() => toDraft(story));
  const [draft, setDraft] = useState(() => toDraft(story));
  const [picker, setPicker] = useState<PickerTarget | null>(null);
  const [saving, setSaving] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);

  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const setBlocks = (fn: (b: StoryBlock[]) => StoryBlock[]) => setDraft((d) => ({ ...d, blocks: fn(d.blocks) }));
  const patchBlock = (id: string, patch: Partial<StoryBlock>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? ({ ...b, ...patch } as StoryBlock) : b)));

  const save = useCallback(async () => {
    if (!draft.title.trim()) return;
    // Mirror the server default so the editor and the database agree.
    const final =
      draft.published && !draft.publishedAt ? { ...draft, publishedAt: new Date().toISOString().slice(0, 10) } : draft;
    setSaving(true);
    try {
      await run(saveStory(story.id, final), { loading: 'Saving…', success: final.published ? 'Saved and live' : 'Draft saved' });
      setDraft(final);
      setSaved(final);
    } finally {
      setSaving(false);
    }
  }, [draft, story.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (dirty) save();
      }
    };
    const onUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [dirty, save]);

  function move(i: number, delta: number) {
    setBlocks((bs) => {
      const j = i + delta;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  }

  function onPick(images: StoryImage[]) {
    if (!picker || images.length === 0) return setPicker(null);
    const t = picker;
    if (t.kind === 'cover') {
      const [img] = images;
      update({ coverImage: img.src, coverWidth: img.width, coverHeight: img.height });
    } else if (t.kind === 'new-photo') {
      setBlocks((bs) => [...bs, ...images.map((image) => ({ id: uid(), type: 'photo' as const, image, size: 'wide' as const }))]);
    } else if (t.kind === 'new-row') {
      setBlocks((bs) => [...bs, { id: uid(), type: 'row', images }]);
    } else if (t.kind === 'replace') {
      patchBlock(t.blockId, { image: images[0] } as Partial<StoryBlock>);
    } else if (t.kind === 'row-add') {
      setBlocks((bs) =>
        bs.map((b) => (b.id === t.blockId && b.type === 'row' ? { ...b, images: [...b.images, ...images].slice(0, 3) } : b))
      );
    }
    setPicker(null);
  }

  const pickerMax =
    picker?.kind === 'new-photo' ? 12 : picker?.kind === 'new-row' ? 3 : picker?.kind === 'row-add' ? picker.room : 1;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-6">
        <div className="flex items-center gap-3 text-sm">
          <Link href="/admin/stories" className="text-ink-3 hover:text-ink">
            ← All stories
          </Link>
        </div>

        <Panel>
          <div className="space-y-4">
            <AutoTextarea
              aria-label="Title"
              rows={1}
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
              placeholder="Title"
              className="display w-full resize-none bg-transparent text-5xl outline-none placeholder:text-ink-3"
            />
            <AutoTextarea
              aria-label="Standfirst"
              rows={2}
              value={draft.dek ?? ''}
              onChange={(e) => update({ dek: e.target.value })}
              placeholder="Standfirst: one or two sentences that set the scene."
              className="w-full resize-none bg-transparent font-serif text-xl italic leading-snug text-ink-2 outline-none placeholder:text-ink-3"
            />
          </div>
        </Panel>

        {draft.blocks.map((b, i) => (
          <section key={b.id} className="group border border-rule bg-paper">
            <div className="flex items-center justify-between border-b border-rule px-4 py-2 text-xs text-ink-3">
              <span className="flex items-center gap-2 uppercase tracking-[0.12em]">
                {b.type === 'text' ? <Type size={12} /> : b.type === 'photo' ? <ImageIcon size={12} /> : <Images size={12} />}
                {b.type === 'text' ? 'Text' : b.type === 'photo' ? 'Photo' : 'Photo row'}
              </span>
              <span className="flex items-center gap-1">
                <Button size="sm" variant="ghost" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                  <ArrowUp size={13} />
                </Button>
                <Button size="sm" variant="ghost" aria-label="Move down" disabled={i === draft.blocks.length - 1} onClick={() => move(i, 1)}>
                  <ArrowDown size={13} />
                </Button>
                <Button size="sm" variant="danger" aria-label="Remove block" onClick={() => setBlocks((bs) => bs.filter((x) => x.id !== b.id))}>
                  <Trash2 size={13} />
                </Button>
              </span>
            </div>

            <div className="p-4">
              {b.type === 'text' && (
                <>
                  <AutoTextarea
                    aria-label="Text"
                    rows={6}
                    value={b.text}
                    onChange={(e) => patchBlock(b.id, { text: e.target.value })}
                    placeholder="Write here. Leave a blank line between paragraphs."
                    className="w-full resize-none bg-transparent font-serif text-lg leading-relaxed outline-none placeholder:text-ink-3"
                  />
                  <p className="mt-2 text-xs text-ink-3">
                    Blank line = new paragraph · start a line with <code>## </code> for a heading, <code>&gt; </code> for a pull quote
                  </p>
                </>
              )}

              {b.type === 'photo' && (
                <div className="grid gap-4 sm:grid-cols-[220px_1fr]">
                  <button type="button" onClick={() => setPicker({ kind: 'replace', blockId: b.id })} className="group/img relative aspect-[4/3] overflow-hidden bg-paper-3">
                    <Image src={b.image.src} alt="" fill sizes="220px" className="object-cover" />
                    <span className="absolute inset-0 flex items-center justify-center bg-night/50 text-xs text-paper opacity-0 transition-opacity group-hover/img:opacity-100">
                      Change photo
                    </span>
                  </button>
                  <div className="space-y-4">
                    <Field label="Caption">
                      <input
                        className={inputClass}
                        value={b.image.caption ?? ''}
                        onChange={(e) => patchBlock(b.id, { image: { ...b.image, caption: e.target.value } })}
                      />
                    </Field>
                    <div>
                      <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-ink-3">Size</span>
                      <div className="flex gap-1">
                        {(
                          [
                            ['text', 'Text width'],
                            ['wide', 'Wide'],
                            ['full', 'Full bleed'],
                          ] as const
                        ).map(([size, label]) => (
                          <button
                            key={size}
                            type="button"
                            aria-pressed={b.size === size}
                            onClick={() => patchBlock(b.id, { size })}
                            className={`border px-3 py-1.5 text-xs ${b.size === size ? 'border-ink bg-ink text-paper' : 'border-rule text-ink-2 hover:border-ink-3'}`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {b.type === 'row' && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-3">
                    {b.images.map((img, k) => (
                      <div key={k} className="w-44 space-y-2">
                        <div className="relative aspect-[4/3] overflow-hidden bg-paper-3">
                          <Image src={img.src} alt="" fill sizes="176px" className="object-cover" />
                          <button
                            type="button"
                            aria-label="Remove from row"
                            onClick={() => patchBlock(b.id, { images: b.images.filter((_, x) => x !== k) })}
                            className="absolute right-1 top-1 bg-paper/90 p-1 text-ink-2 hover:text-accent-deep"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                        <input
                          aria-label="Caption"
                          placeholder="Caption"
                          className={`${inputClass} py-1 text-xs`}
                          value={img.caption ?? ''}
                          onChange={(e) =>
                            patchBlock(b.id, { images: b.images.map((x, j) => (j === k ? { ...x, caption: e.target.value } : x)) })
                          }
                        />
                      </div>
                    ))}
                    {b.images.length < 3 && (
                      <button
                        type="button"
                        onClick={() => setPicker({ kind: 'row-add', blockId: b.id, room: 3 - b.images.length })}
                        className="flex aspect-[4/3] w-44 items-center justify-center border border-dashed border-rule text-xs text-ink-3 hover:border-ink-3 hover:text-ink-2"
                      >
                        + Add photo
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-ink-3">Two or three photos shown side by side.</p>
                </div>
              )}
            </div>
          </section>
        ))}

        <div className="flex flex-wrap items-center gap-2 border border-dashed border-rule p-4">
          <span className="mr-2 text-sm text-ink-3">Add</span>
          <Button size="sm" onClick={() => setBlocks((bs) => [...bs, { id: uid(), type: 'text', text: '' }])}>
            <Type size={13} /> Text
          </Button>
          <Button size="sm" onClick={() => setPicker({ kind: 'new-photo' })}>
            <ImageIcon size={13} /> Photo
          </Button>
          <Button size="sm" onClick={() => setPicker({ kind: 'new-row' })}>
            <Images size={13} /> Photo row
          </Button>
        </div>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-20">
        <Panel>
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className={draft.published ? 'text-ink' : 'text-ink-3'}>{draft.published ? 'Published' : 'Draft'}</span>
              <span className="text-xs text-ink-3">{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
            </div>
            <Button variant="primary" className="w-full" disabled={!dirty || saving || !draft.title.trim()} onClick={save}>
              {saving ? 'Saving…' : dirty ? 'Save  ⌘S' : 'Saved'}
            </Button>
            <label className="flex cursor-pointer items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={draft.published}
                onChange={(e) => update({ published: e.target.checked })}
                className="h-4 w-4 accent-[var(--color-ink)]"
              />
              Published on the site
            </label>
            {saved.published && (
              <Link href={`/stories/${story.id}`} target="_blank" className="block text-sm text-ink-2 hover:text-ink">
                View live story ↗
              </Link>
            )}
          </div>
        </Panel>

        <Panel>
          <div className="space-y-4">
            <Field label="Date" hint="Defaults to today when first published.">
              <input
                type="date"
                className={inputClass}
                value={draft.publishedAt ?? ''}
                onChange={(e) => update({ publishedAt: e.target.value || null })}
              />
            </Field>
            <Field label="Destination">
              <select
                className={inputClass}
                value={draft.destinationId ?? ''}
                onChange={(e) => update({ destinationId: e.target.value || null })}
              >
                <option value="">— None</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </Field>
            <div>
              <span className="mb-1.5 block text-xs font-medium uppercase tracking-[0.12em] text-ink-3">Cover photo</span>
              <button
                type="button"
                onClick={() => setPicker({ kind: 'cover' })}
                className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden border border-dashed border-rule bg-paper-2 text-xs text-ink-3 hover:border-ink-3"
              >
                {draft.coverImage ? (
                  <Image src={draft.coverImage} alt="" fill sizes="300px" className="object-cover" />
                ) : (
                  'Choose a cover (defaults to the first photo)'
                )}
              </button>
              {draft.coverImage && (
                <button
                  type="button"
                  className="mt-2 text-xs text-ink-3 hover:text-ink"
                  onClick={() => update({ coverImage: null, coverWidth: null, coverHeight: null })}
                >
                  Use first photo instead
                </button>
              )}
            </div>
          </div>
        </Panel>

        <p className="px-1 text-xs text-ink-3">
          {draft.blocks.length} blocks · about {readingMinutes({ ...story, ...draft })} min read
        </p>

        <Button
          variant="danger"
          className="w-full"
          onClick={() =>
            confirmToast(`Delete “${draft.title}”?`, 'This cannot be undone.', 'Delete', async () => {
              await run(removeStory(story.id), { loading: 'Deleting…', success: 'Story deleted' });
              router.push('/admin/stories');
            })
          }
        >
          Delete story
        </Button>
      </aside>

      {picker && (
        <PhotoPicker
          destinations={destinations}
          initialDestination={draft.destinationId}
          max={pickerMax}
          onPick={onPick}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}
