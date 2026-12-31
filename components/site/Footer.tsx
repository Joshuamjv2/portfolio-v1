import Link from "next/link";
import type { Content } from "@/lib/content/schema";

export function Footer({ content }: { content: Content }) {
  const { profile } = content;
  const links = [
    { href: profile.github, label: "GitHub" },
    { href: profile.linkedin, label: "LinkedIn" },
    { href: profile.x, label: "X" },
  ].filter((l) => l.href);
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex max-w-[1040px] flex-wrap items-center justify-between gap-4 px-5 py-7 font-mono text-[13px] text-faint sm:px-8">
        <span>
          © {profile.name} · {profile.location}
        </span>
        <div className="flex flex-wrap gap-5">
          <Link href="/blog" className="hover:text-fg">Blog</Link>
          <a href="/blog/rss.xml" className="hover:text-fg">RSS</a>
          {links.map((l) => (
            <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer me" className="hover:text-fg">
              {l.label}
            </a>
          ))}
        </div>
      </div>
    </footer>
  );
}
