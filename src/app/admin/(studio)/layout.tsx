import Link from 'next/link';
import { signOut } from '@/lib/auth';
import { site } from '@/config/site';
import StudioNav from '@/components/admin/StudioNav';

export const dynamic = 'force-dynamic';

async function logout() {
  'use server';
  await signOut({ redirectTo: '/admin/login' });
}

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-rule bg-paper">
        <div className="mx-auto flex h-14 max-w-[1500px] items-center gap-8 px-5">
          <Link href="/admin" className="flex items-baseline gap-2">
            <span className="font-serif text-lg">{site.name}</span>
            <span className="eyebrow text-ink-3">Studio</span>
          </Link>
          <StudioNav />
          <div className="ml-auto flex items-center gap-5 text-sm">
            <Link href="/" target="_blank" className="text-ink-2 hover:text-ink">
              View site ↗
            </Link>
            <form action={logout}>
              <button type="submit" className="text-ink-3 hover:text-ink">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] px-5 py-8">{children}</div>
    </>
  );
}
