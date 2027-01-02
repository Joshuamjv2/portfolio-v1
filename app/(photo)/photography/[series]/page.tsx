import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/photo/Gallery";
import { ProjectStory } from "@/components/photo/ProjectStory";
import { getContent } from "@/lib/content/store";
import { ALL, collectionExists, findProject, findSeries, photoUrl, projectOf, seriesCards, seriesPhotos, seriesTitle, viewerHref } from "@/lib/photography";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";

export const instant = false; // new projects and series render on first visit

/** Serves photo projects (a grid of their series) and single series (a grid of photos). */
export async function generateStaticParams() {
  const { series, photoProjects } = await getContent();
  return [{ series: ALL }, ...[...photoProjects, ...series].map((s) => ({ series: s.slug }))];
}

export async function generateMetadata({ params }: PageProps<"/photography/[series]">): Promise<Metadata> {
  const { series: slug } = await params;
  const content = await getContent();
  const photos = seriesPhotos(content, slug);
  if (!collectionExists(content, slug)) return { title: "Not found", robots: { index: false } };
  const s = findProject(content, slug) ?? findSeries(content, slug);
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
  if (!collectionExists(content, slug)) notFound();
  const photos = seriesPhotos(content, slug);
  const project = findProject(content, slug);
  const s = project ?? findSeries(content, slug);
  const parent = project ? undefined : projectOf(content, findSeries(content, slug));
  const inside = project ? seriesCards(content, project.slug) : [];
  const date = project ? "" : findSeries(content, slug)?.date;
  const others = project ? [] : seriesCards(content, parent?.slug).filter((x) => x.slug !== slug);

  const structured = {
    "@context": "https://schema.org",
    "@type": project ? "CollectionPage" : "ImageGallery",
    name: seriesTitle(content, slug),
    description: s?.description || undefined,
    url: photoUrl(`/photography/${slug}`),
    author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: content.profile.name },
    isPartOf: parent ? { "@type": "CollectionPage", name: parent.title, url: photoUrl(`/photography/${parent.slug}`) } : undefined,
    hasPart: project ? inside.map((x) => ({ "@type": "ImageGallery", name: x.title, url: photoUrl(`/photography/${x.slug}`) })) : undefined,
    image: project ? undefined : photos.map((p, i) => ({ "@type": "ImageObject", contentUrl: absoluteUrl(p.src), name: p.caption || undefined, url: photoUrl(viewerHref(slug, i)) })),
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 pb-24 sm:px-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav aria-label="Breadcrumb" className="pt-8 font-mono text-xs text-[#5C5E57]">
        <Link href="/photography" className="hover:text-[#C2410C]">← Photography</Link>
        {parent && (
          <>
            {" / "}
            <Link href={`/photography/${parent.slug}`} className="hover:text-[#C2410C]">{parent.title}</Link>
          </>
        )}
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-6 pt-6 pb-10">
        <div>
          <h1 className="font-serif text-[34px] leading-none md:text-[42px]">
            {seriesTitle(content, slug)}
            <span className="text-[#C2410C]">.</span>
          </h1>
          <p className="mt-3 font-mono text-xs text-[#5C5E57]">
            {date && `${date} · `}
            {project && `${inside.length} series · `}
            {photos.length} photo{photos.length === 1 ? "" : "s"}
          </p>
        </div>
        {s?.description && <p className="max-w-[460px] whitespace-pre-line text-[#4D4F48]">{s.description}</p>}
      </header>

      {project ? (
        <ProjectStory content={content} project={project} />
      ) : photos.length === 0 ? (
        <p className="text-[#4D4F48]">No photos in this series yet.</p>
      ) : (
        <Gallery photos={photos} series={slug} eager={3} />
      )}

      {others.length > 0 && (
        <aside className="mt-16 border-t border-[#141412] pt-4">
          <h2 className="mb-4 font-serif text-3xl">{parent ? `More from ${parent.title}` : "More series"}</h2>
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
