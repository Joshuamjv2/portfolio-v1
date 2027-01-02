import localFont from "next/font/local";
import Link from "next/link";
import { getContent } from "@/lib/content/store";
import { projectCards, seriesCards } from "@/lib/photography";
import { absoluteUrl } from "@/lib/site";

const serif = localFont({
  src: [
    { path: "../../fonts/instrument-serif-latin-400-normal.woff2", style: "normal", weight: "400" },
    { path: "../../fonts/instrument-serif-latin-400-italic.woff2", style: "italic", weight: "400" },
  ],
  variable: "--font-instrument",
  display: "swap",
});

/** The photography site has its own look: always light, serif headings, photos on white. */
export default async function PhotographyLayout({ children }: LayoutProps<"/photography">) {
  const content = await getContent();
  const { profile, photography } = content;
  return (
    <div data-theme="light" className={`${serif.variable} min-h-screen bg-white text-[#141412]`} style={{ colorScheme: "light" }}>
      <a href="#photo-main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#141412] focus:px-4 focus:py-2 focus:text-white">
        Skip to content
      </a>
      <header className="border-b border-[#ECEAE4]">
        <nav aria-label="Photography" className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-10">
          <Link href="/photography" className="flex items-baseline gap-2.5">
            <span className="font-serif text-[26px] leading-none sm:text-[28px]">
              {profile.shortName} M<span className="text-[#C2410C]">.</span>
            </span>
            <span className="font-mono text-[11px] tracking-[0.08em] text-[#5C5E57] uppercase">Photography</span>
          </Link>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
            {projectCards(content).length > 0 && <li><Link href="/photography#projects" className="hover:text-[#C2410C]">Projects</Link></li>}
            {seriesCards(content).length > 0 && <li><Link href="/photography#series" className="hover:text-[#C2410C]">Series</Link></li>}
            <li><Link href="/photography/all/1" className="hover:text-[#C2410C]">All photos</Link></li>
            <li><Link href="/photography#about" className="hover:text-[#C2410C]">About</Link></li>
            <li><Link href="/photography#contact" className="hover:text-[#C2410C]">Contact</Link></li>
            <li><a href={absoluteUrl("/")} className="font-mono text-xs text-[#5C5E57] hover:text-[#C2410C]">← Developer portfolio</a></li>
          </ul>
        </nav>
      </header>
      <div id="photo-main">{children}</div>
      <footer className="border-t border-[#ECEAE4]">
        <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-4 px-5 py-6 font-mono text-xs text-[#5C5E57] sm:px-10">
          <span>© {profile.name} · All photos are mine; please ask before using them</span>
          <span className="flex gap-4">
            {photography.instagram && <a href={photography.instagram} target="_blank" rel="noopener noreferrer me" className="hover:text-[#C2410C]">Instagram</a>}
            <a href={`mailto:${profile.email}`} className="hover:text-[#C2410C]">{profile.email}</a>
          </span>
        </div>
      </footer>
    </div>
  );
}
