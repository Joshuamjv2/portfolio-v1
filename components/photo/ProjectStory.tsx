import Link from "next/link";
import { headings, Markdown } from "@/components/Markdown";
import type { Content, PhotoProject } from "@/lib/content/schema";
import { projectArticles } from "@/lib/content/store";
import { articleHref, findSeries, knownPhotos, seriesCards, seriesPhotos, viewerHref } from "@/lib/photography";
import { formatDate, readingTime } from "@/lib/site";
import { CollectionGrid } from "./CollectionCard";
import { Gallery } from "./Gallery";
import { PhotoImage } from "./PhotoImage";

const IN_FULL = 6; // series shown with their pictures; any more are listed as cards
const PREVIEW = 6; // pictures shown per series

/** A photo project, top to bottom: cover, the write-up, the pictures series by series, then its articles. */
export function ProjectStory({ content, project }: { content: Content; project: PhotoProject }) {
  const series = seriesCards(content, project.slug);
  const photos = seriesPhotos(content, project.slug);
  const articles = projectArticles(content, project.slug);
  const coverSrc = project.cover || photos[0]?.src;
  const cover = coverSrc ? (photos.find((p) => p.src === coverSrc) ?? content.photos.find((p) => p.src === coverSrc) ?? { src: coverSrc, alt: project.title, width: 0, height: 0, blur: "" }) : null;
  const contents = project.body ? headings(project.body) : [];
  const sections = [
    project.body && { id: "story", label: "Story" },
    series.length > 0 && { id: "pictures", label: "Pictures" },
    articles.length > 0 && { id: "journal", label: "Journal" },
  ].filter((x) => !!x);

  return (
    <>
      {cover && (
        <div className="relative aspect-[3/2] max-h-[820px] bg-[#F6F5F1] sm:aspect-auto sm:h-[72svh]">
          <PhotoImage photo={cover} priority sizes="(min-width: 1280px) 1200px, 100vw" fit />
        </div>
      )}

      {sections.length > 1 && (
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-b border-[#ECEAE4] pb-4 font-mono text-xs">
          {sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="text-[#5C5E57] hover:text-[#C2410C]">{s.label}</a>
          ))}
        </nav>
      )}

      {project.body && (
        <section id="story" aria-label="Story" className="scroll-mt-6 pt-12 md:pt-16">
          <div className={contents.length > 1 ? "grid gap-x-14 gap-y-10 lg:grid-cols-[190px_minmax(0,900px)]" : "max-w-[900px]"}>
            {contents.length > 1 && (
              <nav aria-label="Contents" className="self-start text-sm lg:sticky lg:top-8">
                <p className="mb-3 font-mono text-[11px] tracking-[0.08em] text-[#5C5E57] uppercase">Contents</p>
                <ol className="flex flex-col gap-2 border-l border-[#DAD7CE] pl-4">
                  {contents.map((h) => (
                    <li key={h.id}>
                      <a href={`#${h.id}`} className="text-[#4D4F48] hover:text-[#C2410C]">{h.text}</a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}
            <Markdown photos={knownPhotos(content)} className="prose-photo">{project.body}</Markdown>
          </div>
        </section>
      )}

      {series.length > 0 && (
        <section id="pictures" className="scroll-mt-6 pt-16 md:pt-24">
          <div className="mb-10 flex flex-wrap items-baseline justify-between gap-4 border-t border-[#141412] pt-4">
            <h2 className="font-serif text-[28px] leading-none md:text-[32px]">The pictures</h2>
            <Link href={viewerHref(project.slug, 0)} className="text-sm font-semibold text-[#C2410C]">View all {photos.length} one by one →</Link>
          </div>
          <div className="flex flex-col gap-16 md:gap-20">
            {series.slice(0, IN_FULL).map((card) => {
              const inside = seriesPhotos(content, card.slug);
              const s = findSeries(content, card.slug);
              return (
                <article key={card.slug}>
                  <header className="mb-6 flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
                    <div>
                      <h3 className="font-serif text-2xl leading-tight md:text-[28px]">
                        <Link href={`/photography/${card.slug}`} className="hover:text-[#C2410C]">{card.title}</Link>
                      </h3>
                      <p className="mt-1 font-mono text-xs text-[#5C5E57]">{[card.date, card.summary].filter(Boolean).join(" · ")}</p>
                    </div>
                    {s?.description && <p className="max-w-[460px] text-[#4D4F48]">{s.description}</p>}
                  </header>
                  {inside.length > 0 ? <Gallery photos={inside} series={card.slug} limit={PREVIEW} /> : <p className="text-[#4D4F48]">Photos are on the way.</p>}
                  {inside.length > PREVIEW && (
                    <Link href={`/photography/${card.slug}`} className="mt-6 inline-block text-sm font-semibold text-[#C2410C]">
                      All {inside.length} photos from {card.title} →
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
          {series.length > IN_FULL && (
            <div className="mt-20">
              <h3 className="mb-6 font-serif text-2xl">More from this project</h3>
              <CollectionGrid items={series.slice(IN_FULL)} />
            </div>
          )}
        </section>
      )}

      {articles.length > 0 && (
        <section id="journal" className="scroll-mt-6 pt-16 md:pt-24">
          <h2 className="border-t border-[#141412] pt-4 pb-6 font-serif text-[28px] leading-none md:text-[32px]">Journal</h2>
          <ul>
            {articles.map((a) => (
              <li key={a.slug} className="border-t border-[#ECEAE4] first:border-t-0">
                <Link href={articleHref(project.slug, a.slug)} className="group flex flex-wrap items-center gap-x-10 gap-y-4 py-6">
                  {a.cover && (
                    <div className="relative h-32 w-48 flex-none bg-[#F6F5F1]">
                      <PhotoImage photo={content.photos.find((p) => p.src === a.cover) ?? { src: a.cover, alt: a.coverAlt, width: 0, height: 0 }} sizes="192px" fit />
                    </div>
                  )}
                  <div className="min-w-0 flex-[1_1_320px]">
                    <p className="font-mono text-xs text-[#5C5E57]">
                      <time dateTime={a.date}>{formatDate(a.date)}</time> · {readingTime(a.body)} min read
                    </p>
                    <h3 className="mt-1.5 font-serif text-2xl leading-tight group-hover:text-[#C2410C]">{a.title}</h3>
                    {a.excerpt && <p className="mt-1.5 max-w-[620px] text-[#4D4F48]">{a.excerpt}</p>}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!project.body && series.length === 0 && articles.length === 0 && <p className="text-[#4D4F48]">This project is just getting started.</p>}
    </>
  );
}
