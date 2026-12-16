import Image from 'next/image';
import type { StoryBlock, StoryImage } from '@/lib/types';
import { DEFAULT_RATIO } from '@/lib/site-helpers';
import { rowSizes } from '@/lib/image-sizes';

/**
 * Story text is plain text: blank lines separate paragraphs, a line starting
 * with "## " is a heading and "> " a pull quote. Rendered as React elements,
 * never as raw HTML.
 */
function TextBlock({ text, opening }: { text: string; opening: boolean }) {
  const chunks = text.split(/\n\s*\n/).map((c) => c.trim()).filter(Boolean);
  return (
    <div className={`prose-story mx-auto max-w-[36rem] px-[var(--gutter)] sm:px-0 ${opening ? 'has-dropcap' : ''}`}>
      {chunks.map((c, i) => {
        if (c.startsWith('## ')) return <h2 key={i}>{c.slice(3)}</h2>;
        if (c.startsWith('> ')) return <blockquote key={i}>{c.replace(/^>\s?/gm, '')}</blockquote>;
        return (
          <p key={i}>
            {c.split('\n').map((line, j, arr) => (
              <span key={j}>
                {line}
                {j < arr.length - 1 && <br />}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function ratio(img: StoryImage) {
  return img.width && img.height ? img.width / img.height : DEFAULT_RATIO;
}

function Caption({ text, className = '' }: { text?: string | null; className?: string }) {
  if (!text) return null;
  return <figcaption className={`mt-3 text-sm italic text-ink-3 font-serif ${className}`}>{text}</figcaption>;
}

function PhotoBlock({ image, size }: { image: StoryImage; size: 'full' | 'wide' | 'text' }) {
  const wrap =
    size === 'full'
      ? 'w-full'
      : size === 'wide'
        ? 'mx-auto max-w-[1200px] px-[var(--gutter)]'
        : 'mx-auto max-w-[44rem] px-[var(--gutter)]';
  const sizes = size === 'full' ? '100vw' : size === 'wide' ? '(min-width: 1200px) 1200px, 100vw' : '(min-width: 704px) 704px, 100vw';
  const r = ratio(image);
  // Portrait photos would tower over the page at full width: cap them at ~88% of the screen height.
  const tall = r < 1;
  return (
    <figure className={wrap} data-reveal>
      <div
        className="relative mx-auto bg-paper-3"
        style={{ aspectRatio: r, maxWidth: tall ? `calc(88svh * ${r.toFixed(4)})` : undefined }}
      >
        <Image src={image.src} alt={image.caption || ''} fill sizes={sizes} quality={100} className="object-cover" />
      </div>
      <Caption
        text={image.caption}
        className={size === 'full' && !tall ? 'px-[var(--gutter)]' : 'mx-auto text-center'}
      />
    </figure>
  );
}

function RowBlock({ images }: { images: StoryImage[] }) {
  if (images.length === 0) return null;
  const total = images.reduce((sum, img) => sum + ratio(img), 0);
  return (
    <figure className="mx-auto max-w-[1200px] px-[var(--gutter)]" data-reveal>
      <div className="flex flex-col gap-3 sm:flex-row">
        {images.map((img, i) => (
          <div key={i} className="min-w-0" style={{ flex: `${ratio(img)} 1 0%` }}>
            <div className="relative bg-paper-3" style={{ aspectRatio: ratio(img) }}>
              <Image
                src={img.src}
                alt={img.caption || ''}
                fill
                sizes={rowSizes(ratio(img) / total)}
                quality={100}
                className="object-cover"
              />
            </div>
          </div>
        ))}
      </div>
      {images.some((i) => i.caption) && (
        <Caption text={images.map((i) => i.caption).filter(Boolean).join(' · ')} />
      )}
    </figure>
  );
}

export default function StoryBody({ blocks }: { blocks: StoryBlock[] }) {
  return (
    <div className="space-y-[clamp(2.5rem,5vw,4.5rem)]">
      {blocks.map((b) => {
        if (b.type === 'text') return <TextBlock key={b.id} text={b.text} opening={b.id === blocks[0].id} />;
        if (b.type === 'photo') return <PhotoBlock key={b.id} image={b.image} size={b.size} />;
        return <RowBlock key={b.id} images={b.images} />;
      })}
    </div>
  );
}
