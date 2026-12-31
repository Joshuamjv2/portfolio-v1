"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export const openPalette = () => window.dispatchEvent(new Event("open-palette"));

export function SearchButton() {
  return (
    <button
      type="button"
      onClick={openPalette}
      aria-label="Search the site"
      className="flex h-10 w-10 items-center justify-center rounded-lg text-muted transition hover:text-fg"
    >
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    </button>
  );
}

export function MobileMenu({ links, resumeUrl }: { links: { href: string; label: string }[]; resumeUrl: string }) {
  const [open, setOpen] = useState(false); // links close it on click
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((o) => !o)}
        className="flex h-10 w-10 items-center justify-center rounded-lg "
      >
        <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h10" />}
        </svg>
      </button>
      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-[65px] bottom-0 z-50 overflow-y-auto border-t border-line bg-ink px-5 pt-3 pb-10">
          <ul>
            {links.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setOpen(false)} className="block border-b border-line py-3 text-lg font-semibold">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          {resumeUrl && (
            <a href={resumeUrl} target="_blank" rel="noopener noreferrer" className="mt-6 block rounded-xl bg-fg py-3.5 text-center font-semibold text-ink">
              Résumé
            </a>
          )}
        </div>
      )}
    </div>
  );
}
