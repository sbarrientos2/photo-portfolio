'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { site } from '@/config/site';

type NavItem = { href: string; label: string };

/** Pages that open with a full-bleed photo; the header sits on top of it. */
function hasHero(pathname: string) {
  return pathname === '/' || /^\/(destinations|stories)\/[^/]+$/.test(pathname);
}

export default function SiteHeader({ nav }: { nav: NavItem[] }) {
  const pathname = usePathname();
  const overlay = hasHero(pathname);
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      // Tuck the header away while reading down; bring it back on any upward scroll.
      setHidden(y > 320 && y > last + 4);
      if (y < last - 4) setHidden(false);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const light = overlay && !scrolled && !open;
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      <header
        className={[
          'fixed inset-x-0 top-0 z-50 transition-[transform,background-color,color,border-color] duration-500 ease-[var(--ease-out-quart)]',
          hidden && !open ? '-translate-y-full' : 'translate-y-0',
          light
            ? 'border-b border-transparent bg-transparent text-paper'
            : 'border-b border-rule/70 bg-paper text-ink',
        ].join(' ')}
      >
        {light && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-36 bg-gradient-to-b from-night/45 to-transparent"
          />
        )}
        <div className="mx-auto flex h-[var(--header-h)] max-w-[1600px] items-center justify-between px-[var(--gutter)]">
          <Link href="/" className="group flex items-baseline gap-3" aria-label={`${site.name}, home`}>
            <span className="font-serif text-[1.35rem] font-normal leading-none tracking-[-0.01em]">
              {site.name}
            </span>
            <span
              className={`eyebrow hidden lg:inline ${light ? 'text-paper/70' : 'text-ink-3'} transition-colors`}
            >
              Photography
            </span>
          </Link>

          <nav aria-label="Main" className="hidden md:block">
            <ul className="flex items-center gap-9">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className="eyebrow link-underline pb-1"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            className="eyebrow -mr-2 p-2 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
      </header>

      <div
        id="mobile-menu"
        className={[
          'fixed inset-0 z-40 flex flex-col bg-paper px-[var(--gutter)] pb-10 pt-[calc(var(--header-h)+2.5rem)] md:hidden',
          'transition-[opacity,visibility] duration-500 ease-[var(--ease-out-quart)]',
          open ? 'visible opacity-100' : 'invisible opacity-0',
        ].join(' ')}
        aria-hidden={!open}
      >
        <nav aria-label="Mobile">
          <ol className="space-y-3">
            {[{ href: '/', label: 'Home' }, ...nav].map((item, i) => (
              <li
                key={item.href}
                className={`transition-[opacity,transform] duration-700 ease-[var(--ease-out-expo)] ${
                  open ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'
                }`}
                style={{ transitionDelay: open ? `${80 + i * 50}ms` : '0ms' }}
              >
                <Link href={item.href} className="flex items-baseline gap-4" tabIndex={open ? 0 : -1}>
                  <span className="numeral w-6 text-xs text-accent">{String(i + 1).padStart(2, '0')}</span>
                  <span className="display text-[2.6rem]">{item.label}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <p className="eyebrow mt-auto text-ink-3">{site.tagline}</p>
      </div>
    </>
  );
}
