import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Components } from "react-markdown";
import { PhotoImage } from "@/components/photo/PhotoImage";

/** A gallery photo the writing may refer to, with the link to its own page. */
export type KnownPhoto = { src: string; alt: string; caption: string; width: number; height: number; blur: string; href?: string };

/** What the editor puts where a caption goes, until you write one. */
export const CAPTION_HINT = "Write a caption";

type ImgNode = { tagName?: string; type: string; value?: string; properties?: Record<string, unknown> };

/**
 * Pictures in Markdown: ![what it shows](link "Caption").
 * On its own line a picture runs full width; pictures on neighbouring lines sit side by side.
 * Uploads carry their size in the link (#1600x1067) so the page never jumps.
 */
export function imageComponents(known: Map<string, KnownPhoto> = new Map(), resolve: (src: string) => string = (s) => s): Components {
  const figure = (props: Record<string, unknown>, key: number, count: number) => {
    const raw = typeof props.src === "string" ? props.src : "";
    if (!raw) return null;
    const size = raw.match(/#(\d{1,5})x(\d{1,5})$/);
    const src = size ? raw.slice(0, size.index) : raw;
    const photo = known.get(src);
    const width = photo?.width || Number(size?.[1] ?? 0);
    const height = photo?.height || Number(size?.[2] ?? 0);
    const written = typeof props.title === "string" ? props.title : (photo?.caption ?? "");
    const caption = written === CAPTION_HINT ? "" : written; // never publish the unfilled hint
    const alt = (typeof props.alt === "string" && props.alt) || photo?.alt || caption || "";
    const ratio = width && height ? width / height : 1.5;
    const image = <PhotoImage photo={{ src: resolve(src), alt, width, height, blur: photo?.blur }} sizes={count > 1 ? "(min-width: 900px) 480px, 100vw" : "(min-width: 1024px) 900px, 100vw"} />;
    return (
      <figure key={key} className="md-figure" style={count > 1 ? { flex: `${ratio} 1 ${Math.round(ratio * 180)}px` } : height > width ? { maxWidth: "34rem" } : undefined}>
        {photo?.href ? <Link href={photo.href} aria-label={`Open ${caption || alt || "photo"}`}>{image}</Link> : image}
        {caption && <figcaption>{caption}</figcaption>}
      </figure>
    );
  };

  return {
    p: ({ node, children, ...rest }: ComponentProps<"p"> & { node?: { children: unknown[] }; children?: ReactNode }) => {
      const nodes = (node?.children ?? []) as ImgNode[];
      const solid = nodes.filter((n) => !(n.type === "text" && !n.value?.trim()) && n.tagName !== "br");
      const images = solid.filter((n) => n.tagName === "img");
      if (images.length && images.length === solid.length) {
        return <div className="md-pictures">{images.map((n, i) => figure(n.properties ?? {}, i, images.length))}</div>;
      }
      return <p {...rest}>{children}</p>;
    },
    // A picture in the middle of a sentence stays in the text.
    // eslint-disable-next-line @next/next/no-img-element
    img: ({ src, alt = "" }) => <img src={typeof src === "string" ? resolve(src.replace(/#\d+x\d+$/, "")) : ""} alt={alt} loading="lazy" decoding="async" />,
  };
}
