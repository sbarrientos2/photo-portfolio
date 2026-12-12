'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ITEMS = [
  { href: '/admin', label: 'Destinations & photos', match: (p: string) => p === '/admin' },
  { href: '/admin/stories', label: 'Stories', match: (p: string) => p.startsWith('/admin/stories') },
];

export default function StudioNav() {
  const pathname = usePathname();
  return (
    <nav className="flex h-full items-stretch gap-6 text-sm">
      {ITEMS.map((item) => {
        const active = item.match(pathname);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center border-b-2 pt-0.5 transition-colors ${
              active ? 'border-ink text-ink' : 'border-transparent text-ink-3 hover:text-ink'
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
