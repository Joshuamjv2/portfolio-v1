import { getContent } from "@/lib/content/store";
import { ogCard, ogSize } from "@/lib/og";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Project case study";

export async function generateStaticParams() {
  const { projects } = await getContent();
  return projects.length ? projects.map((p) => ({ slug: p.slug })) : [{ slug: "__none__" }];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const content = await getContent();
  const p = content.projects.find((x) => x.slug === slug);
  return ogCard({ kicker: p ? `Case study · ${p.kicker}` : "Case study", title: p?.title ?? "Projects", footer: content.profile.name });
}
