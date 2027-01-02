import type { MetadataRoute } from "next";
import { getContent, projectArticles, publishedPosts } from "@/lib/content/store";
import { ALL, articleHref, findSeries, photoUrl, projectCards, seriesPhotos, viewerHref } from "@/lib/photography";
import { absoluteUrl } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getContent();
  const posts = publishedPosts(content);
  const latest = posts[0]?.date;
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    { url: absoluteUrl("/blog"), lastModified: latest, changeFrequency: "weekly", priority: 0.8 },
    { url: photoUrl("/photography"), changeFrequency: "monthly", priority: 0.6 },
    ...[...projectCards(content), ...content.series.filter((s) => seriesPhotos(content, s.slug).length > 0)].map((s) => ({ url: photoUrl(`/photography/${s.slug}`), changeFrequency: "monthly" as const, priority: 0.5 })),
    ...content.photoProjects.flatMap((p) =>
      projectArticles(content, p.slug).map((a) => ({ url: photoUrl(articleHref(p.slug, a.slug)), lastModified: a.date, changeFrequency: "yearly" as const, priority: 0.5 })),
    ),
    ...content.series.flatMap((s) =>
      seriesPhotos(content, s.slug).map((p, i) => ({ url: photoUrl(viewerHref(s.slug, i)), images: [absoluteUrl(p.src)], changeFrequency: "yearly" as const, priority: 0.3 })),
    ),
    ...content.photos
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => !findSeries(content, p.series))
      .map(({ p, i }) => ({ url: photoUrl(viewerHref(ALL, i)), images: [absoluteUrl(p.src)], changeFrequency: "yearly" as const, priority: 0.3 })),
    ...content.projects.map((p) => ({ url: absoluteUrl(`/projects/${p.slug}`), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: absoluteUrl(`/blog/${p.slug}`), lastModified: p.date, changeFrequency: "yearly" as const, priority: 0.6 })),
  ];
}
