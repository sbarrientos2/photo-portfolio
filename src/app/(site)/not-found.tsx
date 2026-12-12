import Link from 'next/link';
import { Container } from '@/components/site/Section';

export default function NotFound() {
  return (
    <Container className="flex min-h-[70svh] flex-col justify-end pb-10 pt-[calc(var(--header-h)+6rem)]">
      <p className="eyebrow text-ink-3">404</p>
      <h1 className="display mt-5 max-w-[12ch] text-[clamp(3rem,9vw,8rem)]">Off the map.</h1>
      <p className="mt-6 max-w-[40ch] text-lg text-ink-2">This page doesn’t exist, or it has moved.</p>
      <div className="mt-10 flex gap-8">
        <Link href="/" className="eyebrow link-underline pb-1">Home →</Link>
        <Link href="/destinations" className="eyebrow link-underline pb-1">Destinations →</Link>
      </div>
    </Container>
  );
}
