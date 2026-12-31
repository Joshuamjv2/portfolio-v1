"use client";

import Link from "next/link";
import { useState } from "react";
import type { Photo } from "@/lib/content/schema";
import { ArrowRight, ImageFrame } from "./ui";

export function PhotoCarousel({ photos, moreHref }: { photos: Photo[]; moreHref: string }) {
  const [i, setI] = useState(0);
  const count = photos.length;
  const photo = photos[i];
  const go = (d: 1 | -1) => setI((x) => (x + d + count) % count);
  const external = /^https?:\/\//.test(moreHref);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Photography"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(1);
        if (e.key === "ArrowLeft") go(-1);
      }}
      className="flex flex-wrap items-center gap-6 md:gap-10"
    >
      <ImageFrame
        key={photo.src}
        src={photo.src}
        alt={photo.alt}
        sizes="(min-width: 1024px) 700px, 100vw"
        className="h-[280px] flex-[3_1_440px] overflow-hidden rounded-xl border border-line sm:h-[360px]"
        inset="inset-3"
      />
      <div className="flex min-w-0 flex-[2_1_280px] flex-col">
        {count > 1 && <p className="mb-2 text-sm text-faint">{pad(i + 1)} / {pad(count)}</p>}
        <div aria-live="polite">
          <h3 className="text-lg font-semibold">{photo.caption || "Untitled"}</h3>
          {photo.story && <p className="mt-3 leading-relaxed text-muted">{photo.story}</p>}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4">
          {count > 1 ? (
            <div className="flex gap-2">
              <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className="flex h-11 w-11 items-center justify-center rounded-full border border-line-3 transition hover:border-fg/50">
                <ArrowRight className="h-4 w-4 rotate-180" />
              </button>
              <button type="button" onClick={() => go(1)} aria-label="Next photo" className="flex h-11 w-11 items-center justify-center rounded-full border border-line-3 transition hover:border-fg/50">
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          ) : null}
          {external ? (
            <a href={moreHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-[15px] font-semibold text-accent">
              See all photography <ArrowRight />
            </a>
          ) : (
            <Link href={moreHref} className="inline-flex items-center gap-2 text-[15px] font-semibold text-accent">
              See all photography <ArrowRight />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
