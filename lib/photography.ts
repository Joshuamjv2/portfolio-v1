import type { Content, Photo, PhotoProject, Series } from "@/lib/content/schema";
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

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const findProject = (content: Content, slug: string) => content.photoProjects.find((p) => p.slug === slug);
export const findSeries = (content: Content, slug: string) => content.series.find((s) => s.slug === slug);
export const projectOf = (content: Content, series?: Series) => (series?.project ? findProject(content, series.project) : undefined);
export const collectionExists = (content: Content, slug: string) => slug === ALL || Boolean(findProject(content, slug) || findSeries(content, slug));

/** Photos in a series, in a whole project (series by series), or everything. */
export function seriesPhotos(content: Content, slug: string): Photo[] {
  if (slug === ALL) return content.photos;
  if (findProject(content, slug)) return content.series.filter((s) => s.project === slug).flatMap((s) => seriesPhotos(content, s.slug));
  return content.photos.filter((p) => p.series === slug);
}

/** A project or series, ready to show as a card. */
export type Collection = {
  slug: string;
  title: string;
  date: string;
  summary: string;
  cover: Pick<Photo, "src" | "alt" | "width" | "height" | "blur"> | null;
};

function collection(content: Content, item: Series | PhotoProject, summary: (photos: number) => string): Collection | null {
  const photos = seriesPhotos(content, item.slug);
  const src = item.cover || photos[0]?.src;
  if (!src) return null; // nothing to show yet
  const cover = photos.find((p) => p.src === src) ?? { src, alt: item.title, width: 0, height: 0, blur: "" };
  return { slug: item.slug, title: item.title, date: "date" in item ? item.date : "", summary: summary(photos.length), cover };
}

const present = <T,>(x: T | null): x is T => x !== null;

/** Series cards: those inside one project, or the ones standing alone when no project is given. */
export function seriesCards(content: Content, project?: string): Collection[] {
  return content.series
    .filter((s) => (project ? s.project === project : !projectOf(content, s)))
    .map((s) => collection(content, s, (n) => plural(n, "photo")))
    .filter(present);
}

export function projectCards(content: Content): Collection[] {
  return content.photoProjects.map((p) => collection(content, p, (n) => `${plural(seriesCards(content, p.slug).length, "series", "series")} · ${plural(n, "photo")}`)).filter(present);
}

export function seriesTitle(content: Content, slug: string) {
  return slug === ALL ? "All photos" : (findProject(content, slug)?.title ?? findSeries(content, slug)?.title ?? slug);
}

export const viewerHref = (series: string, index: number) => `/photography/${series}/${index + 1}`;

export const articleHref = (project: string, article: string) => `/photography/${project}/journal/${article}`;

/** Gallery photos by link, so pictures in a write-up keep their size, title and a link to their own page. */
export function knownPhotos(content: Content) {
  const positions = new Map<string, number>();
  return new Map(
    content.photos.map((p, i) => {
      const home = findSeries(content, p.series)?.slug ?? ALL;
      const index = home === ALL ? i : (positions.get(home) ?? 0);
      if (home !== ALL) positions.set(home, index + 1);
      return [p.src, { src: p.src, alt: p.alt, caption: p.caption, width: p.width, height: p.height, blur: p.blur, href: viewerHref(home, index) }];
    }),
  );
}

export const photoMeta = (p: Photo) => [p.camera, p.lens, p.settings].filter(Boolean).join(" · ");

/** Old links pointed at /photos; treat them as the new section. */
export const photographyLink = (url: string) => (!url || url === "/photos" ? "/photography" : url);
