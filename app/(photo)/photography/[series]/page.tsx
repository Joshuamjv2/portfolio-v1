import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PhotoImage } from "@/components/photo/PhotoImage";
import { getContent } from "@/lib/content/store";
import { ALL, photoUrl, seriesPhotos, seriesTitle, viewerHref } from "@/lib/photography";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";

export const instant = false; // new series render on first visit

export async function generateStaticParams() {
  const { series } = await getContent();
  return [{ series: ALL }, ...series.map((s) => ({ series: s.slug }))];
}

export async function generateMetadata({ params }: PageProps<"/photography/[series]">): Promise<Metadata> {
  const { series: slug } = await params;
  const content = await getContent();
  const photos = seriesPhotos(content, slug);
  if (slug !== ALL && !content.series.some((s) => s.slug === slug)) return { title: "Not found", robots: { index: false } };
  const s = content.series.find((x) => x.slug === slug);
  const title = `${seriesTitle(content, slug)} — Photography by ${content.profile.name}`;
  const description = s?.description || `${photos.length} photographs by ${content.profile.name}.`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: photoUrl(`/photography/${slug}`) },
    openGraph: { title, description, url: photoUrl(`/photography/${slug}`), images: photos[0] ? [{ url: absoluteUrl(photos[0].src), alt: photos[0].alt }] : undefined },
  };
}

export default async function SeriesPage({ params }: PageProps<"/photography/[series]">) {
  const { series: slug } = await params;
  const content = await getContent();
  if (slug !== ALL && !content.series.some((s) => s.slug === slug)) notFound();
  const photos = seriesPhotos(content, slug);
  const s = content.series.find((x) => x.slug === slug);
  const others = content.series.filter((x) => x.slug !== slug && seriesPhotos(content, x.slug).length > 0);

  const structured = {
    "@context": "https://schema.org",
    "@type": "ImageGallery",
    name: seriesTitle(content, slug),
    description: s?.description || undefined,
    url: photoUrl(`/photography/${slug}`),
    author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: content.profile.name },
    image: photos.map((p, i) => ({ "@type": "ImageObject", contentUrl: absoluteUrl(p.src), name: p.caption || undefined, url: photoUrl(viewerHref(slug, i)) })),
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 pb-24 sm:px-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav aria-label="Breadcrumb" className="pt-8 font-mono text-xs text-[#5C5E57]">
        <Link href="/photography" className="hover:text-[#C2410C]">← Photography</Link>
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-6 pt-6 pb-10">
        <div>
          <h1 className="font-serif text-[34px] leading-none md:text-[42px]">
            {seriesTitle(content, slug)}
            <span className="text-[#C2410C]">.</span>
          </h1>
          <p className="mt-3 font-mono text-xs text-[#5C5E57]">
            {photos.length} photo{photos.length === 1 ? "" : "s"}
          </p>
        </div>
        {s?.description && <p className="max-w-[460px] whitespace-pre-line text-[#4D4F48]">{s.description}</p>}
      </header>

      {photos.length === 0 ? (
        <p className="text-[#4D4F48]">No photos in this series yet.</p>
      ) : (
        <ul className="columns-1 gap-8 sm:columns-2 lg:columns-3">
          {photos.map((p, i) => (
            <li key={i} className="mb-8 break-inside-avoid">
              <Link href={viewerHref(slug, i)} className="group block" aria-label={`Open ${p.caption || p.alt}`}>
                <PhotoImage photo={p} sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw" priority={i < 3} />
                {p.caption && <p className="mt-2 text-[13px] text-[#5C5E57] group-hover:text-[#C2410C]">{p.caption}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}

      {others.length > 0 && (
        <aside className="mt-16 border-t border-[#141412] pt-4">
          <h2 className="mb-4 font-serif text-3xl">More series</h2>
          <ul className="flex flex-wrap gap-x-8 gap-y-2">
            {others.map((o) => (
              <li key={o.slug}>
                <Link href={`/photography/${o.slug}`} className="font-serif text-2xl hover:text-[#C2410C]">{o.title} →</Link>
              </li>
            ))}
          </ul>
        </aside>
      )}
    </main>
  );
}
