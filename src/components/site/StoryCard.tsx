import Image from 'next/image';
import Link from 'next/link';
import type { Story, StoryImage } from '@/lib/types';
import { formatDate, ratioOf, readingMinutes } from '@/lib/site-helpers';
import { coverSizes } from '@/lib/image-sizes';

export default function StoryCard({
  story,
  cover,
  place,
  size = 'regular',
}: {
  story: Story;
  cover: StoryImage | null;
  place: string | null;
  size?: 'feature' | 'regular';
}) {
  const feature = size === 'feature';
  const meta = [place, formatDate(story.publishedAt), `${readingMinutes(story)} min read`].filter(Boolean);

  return (
    <Link
      href={`/stories/${story.id}`}
      className={`group grid gap-6 ${feature ? 'md:grid-cols-12 md:items-end md:gap-10' : ''}`}
      data-reveal
    >
      <div className={`relative overflow-hidden bg-paper-3 ${feature ? 'aspect-[16/10] md:col-span-8' : 'aspect-[4/3]'}`}>
        {cover && (
          <Image
            src={cover.src}
            alt=""
            fill
            sizes={coverSizes(
              ratioOf(cover),
              feature
                ? [['(min-width: 768px)', '66vw', 16 / 10], [null, '100vw', 16 / 10]]
                : [['(min-width: 768px)', '33vw', 4 / 3], [null, '100vw', 4 / 3]]
            )}
            quality={100}
            className="object-cover transition-transform duration-[1.4s] ease-[var(--ease-out-expo)] group-hover:scale-[1.03]"
          />
        )}
      </div>
      <div className={feature ? 'md:col-span-4 md:pb-2' : ''}>
        <p className="eyebrow text-ink-3">{meta.join('  ·  ')}</p>
        <h3
          className={`display mt-4 transition-colors group-hover:text-accent-deep ${
            feature ? 'text-[clamp(2.2rem,4vw,3.6rem)]' : 'text-[clamp(1.7rem,2.4vw,2.3rem)]'
          }`}
        >
          {story.title}
        </h3>
        {story.dek && (
          <p className={`mt-4 text-ink-2 ${feature ? 'text-lg leading-relaxed' : 'leading-relaxed'}`}>{story.dek}</p>
        )}
        <p className="eyebrow link-underline mt-6 inline-block pb-1 text-ink">Read the story →</p>
      </div>
    </Link>
  );
}
