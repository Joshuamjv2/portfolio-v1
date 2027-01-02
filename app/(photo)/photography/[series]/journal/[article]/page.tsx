import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/Markdown";
import { PhotoImage } from "@/components/photo/PhotoImage";
import { getContent, projectArticles } from "@/lib/content/store";
import { articleHref, findProject, knownPhotos, photoUrl } from "@/lib/photography";
import { absoluteUrl, formatDate, jsonLd, readingTime, siteUrl } from "@/lib/site";

type Props = PageProps<"/photography/[series]/journal/[article]">;

export const instant = false; // new articles render on first visit

export async function generateStaticParams() {
  const content = await getContent();
  const params = content.photoProjects.flatMap((p) => projectArticles(content, p.slug).map((a) => ({ series: p.slug, article: a.slug })));
  return params.length ? params : [{ series: "__none__", article: "__none__" }];
}

async function find(params: Props["params"]) {
  const { series, article } = await params;
  const content = await getContent();
  const project = findProject(content, series);
  const articles = project ? projectArticles(content, project.slug) : [];
  const index = articles.findIndex((a) => a.slug === article);
  return project && index >= 0 ? { content, project, articles, index, post: articles[index] } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const hit = await find(params);
  if (!hit) return { title: "Not found", robots: { index: false } };
  const { post, project, content } = hit;
  const title = `${post.seoTitle || post.title} — ${project.title}`;
  const description = post.seoDescription || post.excerpt || `From ${project.title}, a photo project by ${content.profile.name}.`;
  const url = photoUrl(articleHref(project.slug, post.slug));
  const image = post.cover || project.cover;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, publishedTime: post.date, authors: [content.profile.name], images: image ? [{ url: absoluteUrl(image), alt: post.coverAlt || post.title }] : undefined },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ArticlePage({ params }: Props) {
  const hit = await find(params);
  if (!hit) notFound();
  const { content, project, articles, index, post } = hit;
  const newer = articles[index - 1];
  const older = articles[index + 1];
  const url = photoUrl(articleHref(project.slug, post.slug));
  const structured = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.seoDescription || post.excerpt || undefined,
    datePublished: post.date,
    url,
    mainEntityOfPage: url,
    image: post.cover ? absoluteUrl(post.cover) : undefined,
    isPartOf: { "@type": "CollectionPage", name: project.title, url: photoUrl(`/photography/${project.slug}`) },
    author: { "@type": "Person", "@id": `${siteUrl}/#person`, name: content.profile.name, url: siteUrl },
  };

  return (
    <main className="mx-auto max-w-[960px] px-5 pb-24 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />
      <nav aria-label="Breadcrumb" className="pt-8 font-mono text-xs text-[#5C5E57]">
        <Link href="/photography" className="hover:text-[#C2410C]">← Photography</Link>
        {" / "}
        <Link href={`/photography/${project.slug}`} className="hover:text-[#C2410C]">{project.title}</Link>
      </nav>
      <article>
        <header className="pt-8 pb-10">
          <p className="font-mono text-xs text-[#5C5E57]">
            <time dateTime={post.date}>{formatDate(post.date)}</time> · {readingTime(post.body)} min read
          </p>
          <h1 className="mt-3 max-w-[760px] font-serif text-[34px] leading-[1.08] md:text-[42px]">{post.title}</h1>
          {post.excerpt && <p className="mt-4 max-w-[42rem] text-lg text-[#4D4F48]">{post.excerpt}</p>}
        </header>
        {post.cover && (
          <div className="mb-12">
            <PhotoImage photo={content.photos.find((p) => p.src === post.cover) ?? { src: post.cover, alt: post.coverAlt, width: 0, height: 0 }} priority sizes="(min-width: 960px) 900px, 100vw" />
          </div>
        )}
        <Markdown photos={knownPhotos(content)} className="prose-photo">{post.body}</Markdown>
      </article>
      <nav aria-label="More from this project" className="mt-16 flex flex-wrap justify-between gap-x-10 gap-y-6 border-t border-[#141412] pt-5">
        {older && (
          <Link href={articleHref(project.slug, older.slug)} className="group max-w-[400px]">
            <span className="font-mono text-xs text-[#5C5E57]">← Earlier</span>
            <span className="mt-1 block font-serif text-2xl leading-tight group-hover:text-[#C2410C]">{older.title}</span>
          </Link>
        )}
        {newer && (
          <Link href={articleHref(project.slug, newer.slug)} className="group ml-auto max-w-[400px] text-right">
            <span className="font-mono text-xs text-[#5C5E57]">Next →</span>
            <span className="mt-1 block font-serif text-2xl leading-tight group-hover:text-[#C2410C]">{newer.title}</span>
          </Link>
        )}
        {!older && !newer && (
          <Link href={`/photography/${project.slug}`} className="font-semibold text-[#C2410C]">Back to {project.title} →</Link>
        )}
      </nav>
    </main>
  );
}
