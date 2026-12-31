import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Chip, ImageFrame } from "@/components/site/ui";
import { getContent } from "@/lib/content/store";
import { absoluteUrl, jsonLd, siteUrl } from "@/lib/site";

// New slugs created from the admin render on their first visit (then stay cached),
// so this route is allowed to wait for its data instead of showing a loading shell.
export const instant = false;

export async function generateStaticParams() {
  const { projects } = await getContent();
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { projects } = await getContent();
  const p = projects.find((x) => x.slug === slug);
  if (!p) return { title: "Project not found", robots: { index: false } };
  return {
    title: p.title,
    description: p.summary.slice(0, 300),
    alternates: { canonical: `/projects/${p.slug}` },
    openGraph: { type: "article", title: p.title, description: p.summary.slice(0, 300), url: `/projects/${p.slug}` },
  };
}

export default async function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  const { slug } = await params;
  const { projects, profile } = await getContent();
  const index = projects.findIndex((x) => x.slug === slug);
  if (index === -1) notFound();
  const p = projects[index];
  const next = projects[(index + 1) % projects.length];

  const meta = [
    { label: "Role", value: p.role },
    { label: "Timeline", value: p.timeline },
    { label: "Stack", value: p.stack.join(" · ") },
  ].filter((m) => m.value);

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: p.title,
      description: p.summary,
      url: absoluteUrl(`/projects/${p.slug}`),
      image: p.image ? absoluteUrl(p.image) : undefined,
      author: { "@id": `${siteUrl}/#person` },
      creator: { "@type": "Person", name: profile.name },
      keywords: p.stack.join(", "),
      sameAs: p.live || undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        { "@type": "ListItem", position: 2, name: "Projects", item: absoluteUrl("/#projects") },
        { "@type": "ListItem", position: 3, name: p.title, item: absoluteUrl(`/projects/${p.slug}`) },
      ],
    },
  ];

  return (
    <main className="mx-auto max-w-[1040px] px-5 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav aria-label="Breadcrumb" className="pt-10 font-mono text-[13px] text-faint">
        <Link href="/#projects" className="hover:text-fg">← All projects</Link>
      </nav>

      <header className="pt-8 pb-10">
        <p className="mb-4 font-mono text-[13px] text-accent">Case study · {p.kicker}</p>
        <h1 className="max-w-[800px] font-display text-2xl leading-tight font-semibold tracking-[-0.02em] md:text-[32px]">{p.title}</h1>
        <p className="mt-4 max-w-[720px] text-[17px] leading-relaxed text-muted">{p.summary}</p>
        <dl className="mt-10 grid grid-cols-1 gap-6 border-t border-line pt-7 sm:grid-cols-2 lg:grid-cols-4">
          {meta.map((m) => (
            <div key={m.label}>
              <dt className="font-mono text-xs text-faint uppercase">{m.label}</dt>
              <dd className="mt-1">{m.value}</dd>
            </div>
          ))}
          {(p.live || p.github) && (
            <div>
              <dt className="font-mono text-xs text-faint uppercase">Links</dt>
              <dd className="mt-1 flex flex-wrap gap-x-4">
                {p.live && (
                  <a href={p.live} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent">
                    {p.live.includes("apps.apple.com") ? "App Store" : "Live site"} <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
                {p.github && (
                  <a href={p.github} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent">
                    Code <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                )}
              </dd>
            </div>
          )}
        </dl>
      </header>

      {p.image && (
        <ImageFrame src={p.image} alt={p.imageAlt} priority sizes="(min-width: 1200px) 1136px, 100vw" className="h-[260px] overflow-hidden rounded-[20px] border border-line md:h-[460px]" inset="inset-4 md:inset-8" />
      )}

      {p.problem && (
        <section className="flex flex-wrap gap-x-16 gap-y-4 pt-20">
          <h2 className="flex-[0_1_280px] font-display text-2xl font-semibold tracking-[-0.02em]">The problem</h2>
          <p className="min-w-0 flex-[1_1_560px] leading-[1.75] whitespace-pre-line text-fg-2">{p.problem}</p>
        </section>
      )}

      {p.built.length > 0 && (
        <section className="pt-20">
          <h2 className="mb-8 font-display text-2xl font-semibold tracking-[-0.02em]">What I built</h2>
          <div className={`grid grid-cols-1 gap-5 ${p.built.length % 3 === 0 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {p.built.map((b, i) => (
              <div key={i} className="rounded-2xl border border-line-2 bg-panel p-7">
                <p className="font-mono text-[13px] text-accent">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-2 mb-1.5 font-display text-lg font-semibold">{b.title}</h3>
                <p className="text-muted">{b.text}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {p.stack.length > 0 && (
        <section className="pt-20">
          <h2 className="mb-6 font-display text-2xl font-semibold tracking-[-0.02em]">Stack</h2>
          <div className="flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <Chip key={s}>{s}</Chip>
            ))}
          </div>
        </section>
      )}

      {p.outcomes.length > 0 && (
        <section className="pt-20">
          <h2 className="mb-8 font-display text-2xl font-semibold tracking-[-0.02em]">What changed</h2>
          <div className="grid grid-cols-1 border-t border-line sm:grid-cols-3">
            {p.outcomes.map((o, i) => (
              <div key={i} className={`py-7 ${i ? "sm:border-l sm:border-line sm:pl-6" : ""}`}>
                <p className="font-display text-2xl font-semibold text-accent">{o.value}</p>
                <p className="text-muted-2">{o.label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {p.quote && (
        <blockquote className="mt-14 rounded-2xl bg-panel px-8 py-7 font-display text-xl leading-snug">
          “{p.quote}”
          {p.quoteBy && <footer className="mt-3.5 font-sans text-[15px] text-faint">— {p.quoteBy}</footer>}
        </blockquote>
      )}

      {p.differently && (
        <section className="pt-20">
          <h2 className="mb-6 font-display text-2xl font-semibold tracking-[-0.02em]">What I&apos;d do differently</h2>
          <p className="max-w-[760px] whitespace-pre-line text-fg-2">{p.differently}</p>
        </section>
      )}

      {next && next.slug !== p.slug && (
        <Link href={`/projects/${next.slug}`} className="group mt-20 mb-24 flex items-center justify-between gap-6 rounded-[20px] border border-line-2 px-8 py-9 hover:border-line-3 md:px-10">
          <div>
            <p className="font-mono text-[13px] text-faint">Next project</p>
            <p className="mt-1 font-display text-2xl font-semibold">{next.title}</p>
          </div>
          <ArrowRight className="h-8 w-8 text-accent transition group-hover:translate-x-1" />
        </Link>
      )}
    </main>
  );
}
