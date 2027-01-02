import Link from "next/link";
import type { Photo } from "@/lib/content/schema";
import { viewerHref } from "@/lib/photography";
import { PhotoImage } from "./PhotoImage";

/** Photos in neat rows of equal height, each one whole. Wide and tall shots share a row without cropping. */
export function Gallery({ photos, series, text = true, eager = 0, limit }: { photos: Photo[]; series: string; text?: boolean; eager?: number; limit?: number }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-8">
      {photos.slice(0, limit).map((p, i) => {
        const ratio = p.width && p.height ? p.width / p.height : 1.5;
        return (
          <li key={i} className="min-w-0" style={{ flex: `${ratio} 1 ${Math.round(ratio * 250)}px`, maxWidth: `${Math.round(ratio * 460)}px` }}>
            <Link href={viewerHref(series, i)} className="group block" aria-label={`Open ${p.caption || p.alt}`}>
              <PhotoImage photo={p} sizes="(min-width: 1024px) 620px, (min-width: 640px) 50vw, 100vw" priority={i < eager} />
              {text && p.caption && <p className="mt-3 font-serif text-xl leading-tight group-hover:text-[#C2410C]">{p.caption}</p>}
              {text && p.story && <p className="mt-1 line-clamp-3 text-sm text-[#5C5E57]">{p.story}</p>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
