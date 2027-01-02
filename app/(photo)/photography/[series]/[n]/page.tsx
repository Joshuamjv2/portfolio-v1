import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoImage, PreloadPhotos } from "@/components/photo/PhotoImage";
import { ViewerKeys } from "@/components/photo/ViewerKeys";
import { getContent } from "@/lib/content/store";
import type { Content } from "@/lib/content/schema";
import { ALL, collectionExists, findSeries, photoUrl, seriesPhotos, seriesTitle, viewerHref } from "@/lib/photography";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";

const STAGE_SIZES = "(min-width: 1440px) 1280px, 100vw";

export const instant = false;

export async function generateStaticParams() {
  const content = await getContent();
  const params: { series: string; n: string }[] = [];
  for (const slug of [ALL, ...[...content.photoProjects, ...content.series].map((s) => s.slug)]) {
    seriesPhotos(content, slug).forEach((_, i) => params.push({ series: slug, n: String(i + 1) }));
  }
  return params.length ? params : [{ series: ALL, n: "__none__" }];
}

function find(content: Content, slug: string, n: string) {
  if (!collectionExists(content, slug)) return null;
  if (!/^\d+$/.test(n)) return null;
  const photos = seriesPhotos(content, slug);
  const index = Number(n) - 1;
  const photo = photos[index];
  return photo ? { photos, index, photo } : null;
}

export async function generateMetadata({ params }: PageProps<"/photography/[series]/[n]">): Promise<Metadata> {
  const { series, n } = await params;
  const content = await getContent();
  const hit = find(content, series, n);
  if (!hit) return { title: "Not found", robots: { index: false } };
  const { photo } = hit;
  const title = `${photo.caption || `Photo ${n}`} — ${seriesTitle(content, series)} · ${content.profile.name}`;
  const description = photo.story || photo.alt;
  // The "all" and project copies point search engines at the series copy, so each photo is indexed once.
  const home = findSeries(content, photo.series);
  const ownSeries = home ? home.slug : series;
  const ownIndex = home ? seriesPhotos(content, home.slug).indexOf(photo) : hit.index;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: photoUrl(viewerHref(ownSeries, ownIndex)) },
    openGraph: { type: "article", title, description, url: photoUrl(viewerHref(ownSeries, ownIndex)), images: [{ url: absoluteUrl(photo.src), alt: photo.alt, width: photo.width || undefined, height: photo.height || undefined }] },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PhotoViewer({ params }: PageProps<"/photography/[series]/[n]">) {
  const { series, n } = await params;
  const content = await getContent();
  const hit = find(content, series, n);
  if (!hit) notFound();
  const { photos, index, photo } = hit;
  const prev = index > 0 ? viewerHref(series, index - 1) : null;
  const next = index < photos.length - 1 ? viewerHref(series, index + 1) : null;
  const close = series === ALL ? "/photography" : `/photography/${series}`;
  const facts = [
    ["Place", photo.place],
    ["Year", photo.year],
    ["Camera", photo.camera],
    ["Lens", photo.lens],
    ["Settings", photo.settings],
  ].filter(([, v]) => v);

  const structured = {
    "@context": "https://schema.org",
    "@type": "ImageObject",
    contentUrl: absoluteUrl(photo.src),
    name: photo.caption || undefined,
    description: photo.story || photo.alt,
    width: photo.width || undefined,
    height: photo.height || undefined,
    contentLocation: photo.place ? { "@type": "Place", name: photo.place } : undefined,
    creator: { "@type": "Person", "@id": `${siteUrl}/#person`, name: content.profile.name },
    creditText: content.profile.name,
    copyrightNotice: `© ${content.profile.name}`,
  };

  return (
    <main className="mx-auto max-w-[1440px] px-4 pb-16 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <ViewerKeys prev={prev} next={next} close={close} />

      <div className="flex items-center justify-between gap-4 py-4 font-mono text-xs text-[#5C5E57]">
        <Link href={close} className="hover:text-[#C2410C]">← {seriesTitle(content, series)}</Link>
        <span aria-live="polite">
          {String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}
        </span>
      </div>

      <div className="grid items-center gap-3 sm:grid-cols-[56px_1fr_56px]">
        <Arrow href={prev} dir="prev" className="hidden sm:flex" />
        {/* Same size for every photo, so flipping through them never moves the page. */}
        <figure className="relative h-[60svh] max-h-[1000px] min-w-0 sm:h-[74svh]">
          <PhotoImage key={photo.src} photo={photo} priority sizes={STAGE_SIZES} fit />
        </figure>
        <Arrow href={next} dir="next" className="hidden sm:flex" />
      </div>

      <PreloadPhotos photos={[photos[index + 1], photos[index - 1]]} sizes={STAGE_SIZES} />

      <div className="mt-4 flex justify-between sm:hidden">
        <Arrow href={prev} dir="prev" className="flex" />
        <Arrow href={next} dir="next" className="flex" />
      </div>

      <section className="mx-auto mt-8 flex max-w-[1100px] flex-wrap justify-between gap-x-12 gap-y-6 border-t border-[#ECEAE4] pt-6">
        <div className="max-w-[620px] flex-[1_1_360px]">
          <h1 className="font-serif text-[26px] leading-[1.1] md:text-[30px]">{photo.caption || "Untitled"}</h1>
          {photo.story && <p className="mt-3 whitespace-pre-line text-[#2A2B27]">{photo.story}</p>}
        </div>
        {facts.length > 0 && (
          <dl className="grid flex-[0_1_320px] grid-cols-2 gap-x-6 gap-y-3 self-start">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="font-mono text-[11px] tracking-[0.08em] text-[#5C5E57] uppercase">{k}</dt>
                <dd className="mt-0.5 text-sm">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {photos.length > 1 && (
        <nav aria-label="More photos in this set" className="mx-auto mt-10 max-w-[1100px] overflow-x-auto">
          <ul className="flex gap-3 pb-2">
            {photos.map((p, i) => (
              <li key={i} className="shrink-0">
                <Link
                  href={viewerHref(series, i)}
                  scroll={false}
                  aria-current={i === index ? "page" : undefined}
                  aria-label={`Photo ${i + 1}${p.caption ? `: ${p.caption}` : ""}`}
                  className={`relative block h-16 w-20 bg-[#F6F5F1] ${i === index ? "outline-2 outline-[#C2410C]" : "opacity-70 hover:opacity-100"}`}
                >
                  <PhotoImage photo={p} sizes="80px" fit className="p-1" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
      <p className="mt-6 hidden text-center font-mono sm:block text-[11px] text-[#8A8C84]">Tip: use ← → to flip, Esc to close</p>
    </main>
  );
}

function Arrow({ href, dir, className }: { href: string | null; dir: "prev" | "next"; className: string }) {
  const label = dir === "prev" ? "Previous photo" : "Next photo";
  const glyph = dir === "prev" ? "←" : "→";
  const base = `${className} h-12 w-12 items-center justify-center rounded-full border text-lg`;
  if (!href)
    return (
      <span aria-hidden className={`${base} border-[#ECEAE4] text-[#C9C7C0]`}>
        {glyph}
      </span>
    );
  return (
    <Link href={href} scroll={false} aria-label={label} rel={dir} className={`${base} border-[#141412] hover:border-[#C2410C] hover:bg-[#C2410C] hover:text-white`}>
      {glyph}
    </Link>
  );
}
