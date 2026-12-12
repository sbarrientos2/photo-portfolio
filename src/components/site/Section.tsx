import Link from 'next/link';

/** Section heading: small numbered eyebrow, serif title, optional "see all" link. */
export function SectionHeader({
  index,
  eyebrow,
  title,
  link,
  tone = 'light',
}: {
  index?: string;
  eyebrow: string;
  title: React.ReactNode;
  link?: { href: string; label: string };
  tone?: 'light' | 'dark';
}) {
  const muted = tone === 'dark' ? 'text-mist' : 'text-ink-3';
  return (
    <div className="mb-[clamp(2.5rem,5vw,4.5rem)] flex flex-col gap-6 md:flex-row md:items-end md:justify-between" data-reveal>
      <div>
        <p className={`eyebrow flex items-center gap-3 ${muted}`}>
          {index && <span className="numeral text-accent">{index}</span>}
          {index && <span aria-hidden className="h-px w-8 bg-current opacity-40" />}
          {eyebrow}
        </p>
        <h2 className="display mt-5 max-w-[18ch] text-[clamp(2.4rem,5.2vw,4.6rem)]">{title}</h2>
      </div>
      {link && (
        <Link href={link.href} className={`eyebrow link-underline self-start pb-1 md:self-auto ${tone === 'dark' ? 'text-paper' : 'text-ink'}`}>
          {link.label} →
        </Link>
      )}
    </div>
  );
}

export function Container({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-[1600px] px-[var(--gutter)] ${className}`}>{children}</div>;
}

/** Plain page heading for index pages (no hero photo). */
export function PageIntro({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <Container className="pb-[clamp(3rem,6vw,5rem)] pt-[calc(var(--header-h)+clamp(3.5rem,8vw,7rem))]">
      <p className="eyebrow animate-rise text-ink-3">{eyebrow}</p>
      <h1 className="display mt-5 animate-rise text-[clamp(3.2rem,9vw,8rem)] [animation-delay:120ms]">{title}</h1>
      {children && (
        <div className="mt-8 max-w-[52ch] animate-rise text-lg leading-relaxed text-ink-2 [animation-delay:240ms]">
          {children}
        </div>
      )}
    </Container>
  );
}
