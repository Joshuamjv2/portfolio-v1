import type { Content, Photo } from "@/lib/content/schema";
import { absoluteUrl } from "@/lib/site";

/** Set PHOTOS_HOST (e.g. photos.yourdomain.com) once the subdomain points at this Vercel project. */
export const photosHost = process.env.PHOTOS_HOST?.trim() || "";

/** Canonical URL for a photography page: the subdomain when it's set up, otherwise yoursite.com/photography/… */
export function photoUrl(path = "/photography") {
  if (!photosHost) return absoluteUrl(path);
  const rest = path.replace(/^\/photography/, "") || "/";
  return `https://${photosHost}${rest}`;
}

export const ALL = "all"; // pseudo-series holding every photo

export function seriesPhotos(content: Content, slug: string): Photo[] {
  return slug === ALL ? content.photos : content.photos.filter((p) => p.series === slug);
}

export function seriesList(content: Content) {
  return content.series
    .map((s) => {
      const photos = seriesPhotos(content, s.slug);
      const cover = s.cover || photos[0]?.src || "";
      const coverPhoto = photos.find((p) => p.src === cover);
      return { ...s, cover, coverAlt: coverPhoto?.alt ?? s.title, count: photos.length, coverW: coverPhoto?.width ?? 0, coverH: coverPhoto?.height ?? 0, coverBlur: coverPhoto?.blur ?? "" };
    })
    .filter((s) => s.count > 0 || s.cover);
}

export function seriesTitle(content: Content, slug: string) {
  return slug === ALL ? "All photos" : (content.series.find((s) => s.slug === slug)?.title ?? slug);
}

export const viewerHref = (series: string, index: number) => `/photography/${series}/${index + 1}`;

export const photoMeta = (p: Photo) => [p.camera, p.lens, p.settings].filter(Boolean).join(" · ");

/** Old links pointed at /photos; treat them as the new section. */
export const photographyLink = (url: string) => (!url || url === "/photos" ? "/photography" : url);
