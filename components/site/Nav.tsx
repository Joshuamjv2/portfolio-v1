import Image from "next/image";
import Link from "next/link";
import type { Content } from "@/lib/content/schema";
import { MobileMenu, SearchButton } from "./NavClient";
import { ThemeToggle } from "./ThemeToggle";

export const navLinks = [
  { href: "/#projects", label: "Projects" },
  { href: "/#work", label: "Work" },
  { href: "/photography", label: "Photography" },
  { href: "/blog", label: "Blog" },
  { href: "/#contact", label: "Contact" },
];

export function Nav({ content }: { content: Content }) {
  const { profile } = content;
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/85 backdrop-blur-md">
      <nav aria-label="Main" className="mx-auto flex max-w-[1040px] items-center justify-between gap-6 px-5 py-3 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label={`${profile.name}, home`}>
          <Image src="/images/logo.png" alt="" width={324} height={549} className="h-8 w-auto light:hidden" priority />
          <Image src="/images/logo-dark.png" alt="" width={324} height={549} className="hidden h-8 w-auto light:block" priority />
          <span className="font-display text-base font-semibold tracking-tight max-sm:hidden">{profile.shortName}</span>
        </Link>
        <div className="flex items-center gap-2 md:gap-4">
          <ul className="hidden items-center gap-6 pr-2 text-sm text-muted md:flex">
            {navLinks.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="transition-colors hover:text-fg">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <SearchButton />
          <ThemeToggle />
          {profile.resumeUrl && (
            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden text-sm font-semibold hover:text-accent md:inline-block"
            >
              Résumé
            </a>
          )}
          <MobileMenu links={navLinks} resumeUrl={profile.resumeUrl} />
        </div>
      </nav>
    </header>
  );
}
