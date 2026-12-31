import { getContent, publishedPosts } from "@/lib/content/store";
import { ogCard, ogSize } from "@/lib/og";
import { formatDate } from "@/lib/site";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Blog post";

export async function generateStaticParams() {
  const posts = publishedPosts(await getContent());
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getContent();
  const post = publishedPosts(content).find((p) => p.slug === slug);
  return ogCard({
    kicker: post ? `${post.tag || "Blog"} · ${formatDate(post.date)}` : "Blog",
    title: post?.title ?? "Writing from the trenches",
    footer: `${content.profile.name} · Blog`,
  });
}
