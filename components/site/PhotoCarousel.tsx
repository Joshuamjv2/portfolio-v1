"use client";

import Link from "next/link";
import { useState } from "react";
import { PhotoImage, PreloadPhotos } from "@/components/photo/PhotoImage";
import type { Photo } from "@/lib/content/schema";
import { ArrowRight } from "./ui";

const SIZES = "(min-width: 1024px) 620px, 100vw";

export function PhotoCarousel({ photos, moreHref }: { photos: Photo[]; moreHref: string }) {
  const [i, setI] = useState(0);
  const count = photos.length;
  const photo = photos[i];
  const go = (d: 1 | -1) => setI((x) => (x + d + count) % count);
  const external = /^https?:\/\//.test(moreHref);
  const pad = (n: number) => String(n).padStart(2, "0");
  const arrow = "flex h-11 w-11 items-center justify-center rounded-full border border-line-3 transition hover:border-fg/50";
  const more = "inline-flex items-center gap-2 text-[15px] font-semibold text-accent";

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
      <div className="relative h-[280px] flex-[3_1_440px] overflow-hidden rounded-xl border border-line bg-photo sm:h-[360px]">
        <div className="absolute inset-3">
          <PhotoImage key={photo.src} photo={photo} sizes={SIZES} fit />
        </div>
      </div>
      {count > 1 && <PreloadPhotos photos={[photos[(i + 1) % count], photos[(i - 1 + count) % count]].filter((p, n, all) => p !== photo && all.indexOf(p) === n)} sizes={SIZES} />}
      <div className="flex min-w-0 flex-[2_1_280px] flex-col">
        {count > 1 && (
          <div className="mb-4 flex items-center gap-2">
            <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={arrow}>
              <ArrowRight className="h-4 w-4 rotate-180" />
            </button>
            <button type="button" onClick={() => go(1)} aria-label="Next photo" className={arrow}>
              <ArrowRight className="h-4 w-4" />
            </button>
            <span className="ml-2 text-sm text-faint">
              {pad(i + 1)} / {pad(count)}
            </span>
          </div>
        )}
        {/* Every caption sits in the same grid cell, so the box is as tall as the longest one and nothing moves. */}
        <div className="grid" aria-live="polite">
          {photos.map((p, n) => (
            <div key={n} aria-hidden={n !== i} className={`[grid-area:1/1] ${n === i ? "" : "invisible"}`}>
              <h3 className="text-lg font-semibold">{p.caption || "Untitled"}</h3>
              {p.story && <p className="mt-3 leading-relaxed whitespace-pre-line text-muted">{p.story}</p>}
            </div>
          ))}
        </div>
        <div className="mt-5">
          {external ? (
            <a href={moreHref} target="_blank" rel="noopener noreferrer" className={more}>
              See all photography <ArrowRight />
            </a>
          ) : (
            <Link href={moreHref} className={more}>
              See all photography <ArrowRight />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
