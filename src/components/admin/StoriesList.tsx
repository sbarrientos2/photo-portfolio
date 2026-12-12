'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import type { Destination, Story } from '@/lib/types';
import { createStory } from '@/app/actions';
import { formatDate, readingMinutes, storyCover } from '@/lib/site-helpers';
import { Button, inputClass, run } from './ui';

export default function StoriesList({ stories, destinations }: { stories: Story[]; destinations: Destination[] }) {
  const router = useRouter();
  const [title, setTitle] = useState('');
  const place = (id: string | null) => destinations.find((d) => d.id === id)?.title;

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const id = await run(createStory(title), { loading: 'Creating…', success: 'Story created' });
    router.push(`/admin/stories/${id}`);
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div>
        <p className="eyebrow text-ink-3">Journal</p>
        <h1 className="display mt-2 text-5xl">Stories</h1>
        <p className="mt-3 max-w-[60ch] text-ink-2">
          Photo essays mixing writing and pictures. Drafts stay private until you publish them.
        </p>
      </div>

      <form onSubmit={handleCreate} className="flex gap-2">
        <input
          className={inputClass}
          placeholder="Title of a new story, e.g. “A week in the Colombian Pacific”"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="New story title"
        />
        <Button type="submit" variant="primary" disabled={!title.trim()}>
          <Plus size={14} /> New story
        </Button>
      </form>

      {stories.length === 0 ? (
        <p className="border border-dashed border-rule p-12 text-center text-ink-3">
          No stories yet. Give your first one a title above.
        </p>
      ) : (
        <ul className="divide-y divide-rule border border-rule bg-paper">
          {stories.map((st) => {
            const cover = storyCover(st);
            return (
              <li key={st.id}>
                <Link href={`/admin/stories/${st.id}`} className="flex items-center gap-5 p-4 hover:bg-paper-2">
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden bg-paper-3">
                    {cover && <Image src={cover.src} alt="" fill sizes="96px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-serif text-xl">{st.title}</p>
                    <p className="mt-1 text-xs text-ink-3">
                      {[place(st.destinationId), formatDate(st.publishedAt), `${st.blocks.length} blocks`, `${readingMinutes(st)} min read`]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-[11px] uppercase tracking-wider ${
                      st.published ? 'bg-ink text-paper' : 'border border-rule text-ink-3'
                    }`}
                  >
                    {st.published ? 'Published' : 'Draft'}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
