import Link from 'next/link';
import { site } from '@/config/site';

export default function SiteFooter({ nav }: { nav: { href: string; label: string }[] }) {
  const { email, instagram } = site.contact;
  return (
    <footer className="mt-[clamp(5rem,10vw,9rem)] bg-night text-paper">
      <div className="mx-auto max-w-[1600px] px-[var(--gutter)] pb-10 pt-[clamp(4rem,8vw,7rem)]">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-7">
            <p className="eyebrow text-mist">{site.tagline}</p>
            <p className="display mt-6 max-w-[14ch] text-[clamp(2.6rem,6vw,5.5rem)]">
              {site.name}
            </p>
          </div>

          <nav aria-label="Footer" className="md:col-span-2 md:col-start-9">
            <p className="eyebrow mb-5 text-mist">Explore</p>
            <ul className="space-y-2.5">
              {nav.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="link-underline text-[0.95rem] text-paper/85 hover:text-paper">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {(email || instagram) && (
            <div className="md:col-span-2">
              <p className="eyebrow mb-5 text-mist">Contact</p>
              <ul className="space-y-2.5 text-[0.95rem] text-paper/85">
                {email && (
                  <li>
                    <a href={`mailto:${email}`} className="link-underline hover:text-paper">
                      Email
                    </a>
                  </li>
                )}
                {instagram && (
                  <li>
                    <a
                      href={`https://instagram.com/${instagram}`}
                      className="link-underline hover:text-paper"
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Instagram
                    </a>
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="mt-[clamp(4rem,8vw,6rem)] flex flex-col gap-3 border-t border-paper/15 pt-6 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {site.name}. All photographs are protected by copyright.</p>
          <a href="#main" className="eyebrow link-underline self-start text-mist hover:text-paper sm:self-auto">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}
