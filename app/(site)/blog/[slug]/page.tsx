import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { ImageFrame } from "@/components/site/ui";
import { getContent, publishedPosts } from "@/lib/content/store";
import { articleHref, findProject } from "@/lib/photography";
import { absoluteUrl, formatDate, jsonLd, readingTime, siteUrl } from "@/lib/site";

// New slugs created from the admin render on their first visit (then stay cached),
// so this route is allowed to wait for its data instead of showing a loading shell.
export const instant = false;

export async function generateStaticParams() {
  const posts = publishedPosts(await getContent());
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

async function findPost(slug: string) {
  const content = await getContent();
  const posts = publishedPosts(content);
  const index = posts.findIndex((p) => p.slug === slug);
  return { content, posts, index, post: index === -1 ? null : posts[index] };
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { post, content } = await findPost(slug);
  if (!post) return { title: "Post not found", robots: { index: false } };
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    authors: [{ name: content.profile.name, url: siteUrl }],
    keywords: post.tag ? [post.tag] : undefined,
    openGraph: {
      type: "article",
      title,
      description,
      url: `/blog/${post.slug}`,
      publishedTime: post.date,
      authors: [content.profile.name],
      tags: post.tag ? [post.tag] : undefined,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const { post, posts, index, content } = await findPost(slug);
  if (!post) {
    // Moved into a photo project after being shared: send readers to its new home.
    const moved = content.posts.find((p) => p.slug === slug && p.published && findProject(content, p.photoProject));
    if (moved) permanentRedirect(articleHref(moved.photoProject, moved.slug));
    notFound();
  }
  const newer = posts[index - 1];
  const older = posts[index + 1];
  const url = absoluteUrl(`/blog/${post.slug}`);

  const structured = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.seoDescription || post.excerpt,
    datePublished: post.date,
    dateModified: post.date,
    url,
    mainEntityOfPage: url,
    image: post.cover ? absoluteUrl(post.cover) : absoluteUrl("/icon.png"),
    keywords: post.tag || undefined,
    wordCount: post.body.trim().split(/\s+/).length,
    author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: content.profile.name, url: siteUrl },
    publisher: { "@type": "Person", name: content.profile.name, url: siteUrl },
  };

  return (
    <main className="mx-auto max-w-[760px] px-5 pt-12 pb-24 sm:px-8 md:pt-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav aria-label="Breadcrumb" className="font-mono text-[13px] text-faint">
        <Link href="/blog" className="hover:text-fg">← All posts</Link>
      </nav>
      <article className="pt-10">
        <header>
          <p className="font-mono text-[13px] text-accent">
            {post.tag && <>{post.tag} · </>}
            <time dateTime={post.date}>{formatDate(post.date)}</time> · {readingTime(post.body)} min read
          </p>
          <h1 className="mt-3 font-display text-2xl leading-tight font-semibold tracking-[-0.02em] md:text-[32px]">{post.title}</h1>
          {post.excerpt && <p className="mt-4 text-[17px] text-muted">{post.excerpt}</p>}
        </header>
        {post.cover && (
          <ImageFrame src={post.cover} alt={post.coverAlt} priority sizes="(min-width: 800px) 760px, 100vw" className="mt-10 aspect-[16/9] overflow-hidden rounded-[18px] border border-line" />
        )}
        <div className="mt-10">
          <Markdown>{post.body}</Markdown>
        </div>
      </article>

      <aside className="mt-16 flex flex-wrap items-center justify-between gap-4 border-y border-line py-6">
        <p className="text-muted">
          Written by <Link href="/" className="font-semibold text-fg hover:text-accent">{content.profile.name}</Link>
        </p>
        <div className="flex gap-4 font-mono text-[13px]">
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-accent">
            Share on LinkedIn
          </a>
          <a href={`https://x.com/intent/post?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}`} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-accent">
            Share on X
          </a>
        </div>
      </aside>

      {(newer || older) && (
        <nav aria-label="More posts" className="mt-10 grid gap-4 sm:grid-cols-2">
          {older ? (
            <Link href={`/blog/${older.slug}`} className="rounded-2xl border border-line-2 p-5 hover:border-line-3">
              <p className="font-mono text-xs text-faint">← Older</p>
              <p className="mt-1 font-display text-lg font-semibold">{older.title}</p>
            </Link>
          ) : <span />}
          {newer && (
            <Link href={`/blog/${newer.slug}`} className="rounded-2xl border border-line-2 p-5 text-right hover:border-line-3">
              <p className="font-mono text-xs text-faint">Newer →</p>
              <p className="mt-1 font-display text-lg font-semibold">{newer.title}</p>
            </Link>
          )}
        </nav>
      )}
    </main>
  );
}
