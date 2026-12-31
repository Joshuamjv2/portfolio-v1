import type { Metadata } from "next";
import Link from "next/link";
import { PhotoImage } from "@/components/photo/PhotoImage";
import { getContent } from "@/lib/content/store";
import { ALL, photoMeta, photoUrl, seriesList, viewerHref } from "@/lib/photography";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { profile, photography, photos } = await getContent();
  const title = `Photography by ${profile.name}`;
  const description = photography.intro || `Photographs by ${profile.name}, ${profile.location}.`;
  const cover = photos[0];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: photoUrl("/photography") },
    openGraph: {
      type: "website",
      title,
      description,
      url: photoUrl("/photography"),
      images: cover ? [{ url: absoluteUrl(cover.src), alt: cover.alt, width: cover.width || undefined, height: cover.height || undefined }] : undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PhotographyHome() {
  const content = await getContent();
  const { profile, photography, photos } = content;
  const featured = photos[0];
  const series = seriesList(content);
  const latest = photos.slice(0, 12);
  const columns = [0, 1, 2].map((c) => latest.map((p, i) => ({ p, i })).filter((_, i) => i % 3 === c));

  const structured = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Photography by ${profile.name}`,
    url: photoUrl("/photography"),
    author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: profile.name, url: siteUrl },
    hasPart: series.map((s) => ({ "@type": "ImageGallery", name: s.title, url: photoUrl(`/photography/${s.slug}`) })),
  };

  return (
    <main className="mx-auto max-w-[1280px] px-5 sm:px-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />

      <section className="flex flex-wrap items-end justify-between gap-6 pt-10 pb-7 md:pt-12 md:pb-8">
        <h1 className="max-w-[760px] font-serif text-[34px] leading-none md:text-[42px]">
          Through my lens<span className="text-[#C2410C]">.</span>
        </h1>
        {photography.intro && <p className="max-w-[360px] text-[#4D4F48]">{photography.intro}</p>}
      </section>

      {featured ? (
        <section className="flex flex-wrap items-end gap-10 pb-16 md:pb-20">
          <Link href={viewerHref(ALL, 0)} className="min-w-0 flex-[3_1_640px]" aria-label={`Open ${featured.caption || "featured photo"}`}>
            <PhotoImage photo={featured} priority sizes="(min-width: 1280px) 820px, 100vw" />
          </Link>
          <div className="flex flex-[1_1_260px] flex-col gap-3 pb-1">
            <p className="font-mono text-[11px] tracking-[0.08em] text-[#5C5E57] uppercase">
              Featured{featured.series ? ` · ${content.series.find((s) => s.slug === featured.series)?.title ?? ""}` : ""}
            </p>
            <h2 className="font-serif text-[26px] leading-[1.1] md:text-[30px]">{featured.caption || "Untitled"}</h2>
            {featured.story && <p className="text-[#4D4F48]">{featured.story}</p>}
            {(photoMeta(featured) || featured.place || featured.year) && (
              <p className="font-mono text-xs text-[#5C5E57]">{[featured.place, featured.year, photoMeta(featured)].filter(Boolean).join(" · ")}</p>
            )}
            {featured.series && (
              <Link href={`/photography/${featured.series}`} className="mt-2 inline-flex items-center gap-2 font-semibold text-[#C2410C]">
                View the series →
              </Link>
            )}
          </div>
        </section>
      ) : (
        <p className="pb-20 text-[#4D4F48]">Photos are on the way.</p>
      )}

      {series.length > 0 && (
        <section id="series" className="scroll-mt-6 pb-16 md:pb-20">
          <Heading title="Series" note="Grouped sets of photos, each with its own page" />
          <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {series.map((s) => (
              <li key={s.slug}>
                <Link href={`/photography/${s.slug}`} className="group flex flex-col gap-3.5">
                  <div className="aspect-[4/3] bg-[#F6F5F1] p-4">
                    <div className="relative h-full w-full">
                      {s.cover && <PhotoImage photo={{ src: s.cover, alt: s.coverAlt, width: s.coverW, height: s.coverH, blur: s.coverBlur }} sizes="(min-width: 1024px) 380px, 50vw" fit />}
                    </div>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-serif text-2xl leading-none group-hover:text-[#C2410C]">{s.title}</h3>
                    <span className="font-mono text-xs text-[#5C5E57]">
                      {s.count} photo{s.count === 1 ? "" : "s"}
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {latest.length > 1 && (
        <section id="latest" className="pb-16 md:pb-20">
          <Heading title="Latest" note="Every photo shown whole, never cropped" />
          <div className="flex flex-wrap items-start gap-8">
            {columns.map((col, c) => (
              <div key={c} className="flex min-w-0 flex-[1_1_300px] flex-col gap-8">
                {col.map(({ p, i }) => (
                  <figure key={i}>
                    <Link href={viewerHref(ALL, i)} aria-label={`Open ${p.caption || p.alt}`}>
                      <PhotoImage photo={p} sizes="(min-width: 1024px) 400px, 100vw" />
                    </Link>
                    {p.caption && <figcaption className="mt-2 text-[13px] text-[#5C5E57]">{p.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            ))}
          </div>
          {photos.length > latest.length && (
            <Link href={viewerHref(ALL, 0)} className="mt-10 inline-block font-semibold text-[#C2410C]">
              All {photos.length} photos →
            </Link>
          )}
        </section>
      )}

      <section id="about" className="scroll-mt-6 pb-16 md:pb-20">
        <div className="flex flex-wrap gap-12 border-t border-[#141412] pt-4">
          {photography.portrait && (
            <div className="flex-[0_1_320px]">
              <PhotoImage photo={{ src: photography.portrait, alt: `Portrait of ${profile.name}`, width: 0, height: 0 }} sizes="320px" />
            </div>
          )}
          <div className="flex flex-[1_1_420px] flex-col gap-4">
            <h2 className="font-serif text-[28px] leading-none md:text-[32px]">About</h2>
            {photography.about && <p className="max-w-[560px] text-[17px] whitespace-pre-line text-[#2A2B27]">{photography.about}</p>}
            <dl className="mt-2 grid max-w-[560px] gap-4 sm:grid-cols-3">
              <Fact label="Based in" value={profile.location} />
              {photography.camera && <Fact label="Camera" value={photography.camera} />}
              {photography.lens && <Fact label="Favourite lens" value={photography.lens} />}
            </dl>
          </div>
        </div>
      </section>

      <section id="contact" className="flex scroll-mt-6 flex-wrap items-end justify-between gap-6 border-t border-[#141412] pt-8 pb-16">
        <h2 className="max-w-[640px] font-serif text-[28px] leading-tight md:text-[34px]">
          {photography.contactLine.replace(/\.$/, "")}
          <span className="text-[#C2410C]">.</span>
        </h2>
        <div className="flex flex-col gap-2 font-mono text-sm">
          <a href={`mailto:${profile.email}`} className="hover:text-[#C2410C]">{profile.email} ↗</a>
          {photography.instagram && (
            <a href={photography.instagram} target="_blank" rel="noopener noreferrer me" className="hover:text-[#C2410C]">Instagram ↗</a>
          )}
        </div>
      </section>
    </main>
  );
}

function Heading({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4 border-t border-[#141412] pt-4">
      <h2 className="font-serif text-[28px] leading-none md:text-[32px]">{title}</h2>
      <p className="font-mono text-xs text-[#5C5E57]">{note}</p>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="font-mono text-[11px] tracking-[0.08em] text-[#5C5E57] uppercase">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}
