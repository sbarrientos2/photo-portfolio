import SiteHeader from '@/components/site/SiteHeader';
import SiteFooter from '@/components/site/SiteFooter';
import RevealObserver from '@/components/site/RevealObserver';
import { getSite } from '@/lib/data';
import { publishedStories, themesWithPhotos } from '@/lib/site-helpers';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  const nav = [
    { href: '/destinations', label: 'Destinations' },
    ...(publishedStories(s).length ? [{ href: '/stories', label: 'Stories' }] : []),
    ...(themesWithPhotos(s).length ? [{ href: '/galleries', label: 'Galleries' }] : []),
    { href: '/about', label: 'About' },
  ];

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-ink focus:px-4 focus:py-2 focus:text-paper"
      >
        Skip to content
      </a>
      <SiteHeader nav={nav} />
      <main id="main">{children}</main>
      <SiteFooter nav={nav} />
      <RevealObserver />
    </>
  );
}
