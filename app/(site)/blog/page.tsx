import type { Metadata } from "next";
import Link from "next/link";
import { ImageFrame } from "@/components/site/ui";
import { getContent, publishedPosts } from "@/lib/content/store";
import { absoluteUrl, formatDate, jsonLd, readingTime, siteUrl } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getContent();
  const description = `Notes on building products end to end: frontend, backend, IoT and shipping, by ${profile.name}.`;
  return {
    title: "Blog",
    description,
    alternates: { canonical: "/blog" },
    openGraph: { title: `Blog — ${profile.name}`, description, url: "/blog" },
  };
}

export default async function BlogIndex() {
  const content = await getContent();
  const posts = publishedPosts(content);

  const structured = {
    "@context": "https://schema.org",
    "@type": "Blog",
    url: absoluteUrl("/blog"),
    name: `${content.profile.name} — Blog`,
    author: { "@id": `${siteUrl}/#person` },
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: absoluteUrl(`/blog/${p.slug}`), datePublished: p.date })),
  };

  return (
    <main className="mx-auto max-w-[1040px] px-5 pt-12 pb-24 sm:px-8 md:pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <p className="mb-3 font-mono text-[13px] text-accent">Blog</p>
      <h1 className="max-w-[800px] font-display text-2xl leading-tight font-semibold tracking-[-0.02em] md:text-[32px]">Blog</h1>
      <p className="mt-4 max-w-[600px] text-muted">
        Building products front to back: interfaces, APIs, devices, and what I learn shipping them.{" "}
        <a href="/blog/rss.xml" className="text-accent underline underline-offset-4">RSS feed</a>.
      </p>

      {posts.length === 0 ? (
        <p className="mt-16 border-t border-line pt-8 text-muted-2">First posts are on the way.</p>
      ) : (
        <ul className="mt-10 grid gap-5 md:grid-cols-2">
          {posts.map((p, i) => (
            <li key={p.slug} className={i === 0 ? "md:col-span-2" : ""}>
              <Link href={`/blog/${p.slug}`} className="group flex h-full flex-col overflow-hidden rounded-[18px] border border-line-2 bg-panel hover:border-line-3">
                {p.cover && (
                  <ImageFrame src={p.cover} alt={p.coverAlt} sizes="(min-width: 768px) 1136px, 100vw" priority={i === 0} className={`border-b border-line ${i === 0 ? "aspect-[21/9]" : "aspect-[16/9]"}`} />
                )}
                <div className="flex flex-1 flex-col gap-3 p-6 md:p-8">
                  <p className="font-mono text-xs text-faint">
                    {p.tag} · {formatDate(p.date)} · {readingTime(p.body)} min read
                  </p>
                  <h2 className={`font-display font-semibold tracking-[-0.02em] group-hover:text-accent ${i === 0 ? "text-2xl md:text-[28px]" : "text-xl"}`}>{p.title}</h2>
                  {p.excerpt && <p className="text-muted">{p.excerpt}</p>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
