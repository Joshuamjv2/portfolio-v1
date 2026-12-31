import Image from "next/image";
import type { CSSProperties } from "react";
import type { Photo } from "@/lib/content/schema";

const r2Host = (() => {
  try {
    return process.env.NEXT_PUBLIC_R2_PUBLIC_URL ? new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL).host : null;
  } catch {
    return null;
  }
})();

function optimisable(src: string) {
  if (src.startsWith("/")) return true;
  try {
    return Boolean(r2Host) && new URL(src).host === r2Host;
  } catch {
    return false;
  }
}

/**
 * A tiny blurred copy behind the photo, visible straight away while the real one loads.
 * The SVG stretches it to the photo's exact shape, so no edge shows once the photo is in.
 */
function blurStyle({ blur, width, height }: { blur?: string; width: number; height: number }): CSSProperties {
  if (!blur || !width || !height) return {};
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><image href="${blur}" width="${width}" height="${height}" preserveAspectRatio="none"/></svg>`;
  return {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
    backgroundSize: "contain",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    backgroundOrigin: "content-box",
  };
}

type Props = {
  photo: Pick<Photo, "src" | "alt" | "width" | "height"> & { blur?: string };
  sizes?: string;
  priority?: boolean;
  className?: string;
  /** Fill a fixed box and show the whole photo inside it, so the page never moves. */
  fit?: boolean;
  /** Fetch in the background, for photos about to be shown. */
  preload?: boolean;
};

/** The whole photo, never cropped. Its space is always reserved before it loads. */
export function PhotoImage({ photo, sizes = "100vw", priority, className = "", fit, preload }: Props) {
  const { src, alt, width, height } = photo;
  const style = blurStyle(photo);
  const load = preload ? ({ loading: "eager", fetchPriority: "low" } as const) : { priority };

  if (!fit && !(width && height)) {
    // Size unknown: hold a standard 3:2 space rather than jumping when the photo arrives.
    return (
      <span className="relative block aspect-[3/2] w-full bg-[#F6F5F1]">
        <PhotoImage photo={photo} sizes={sizes} priority={priority} className={className} fit />
      </span>
    );
  }
  if (optimisable(src)) {
    return fit ? (
      <Image src={src} alt={alt} fill sizes={sizes} {...load} className={`object-contain ${className}`} style={style} />
    ) : (
      <Image src={src} alt={alt} width={width} height={height} sizes={sizes} {...load} className={`block h-auto w-full ${className}`} style={style} />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={fit ? undefined : width}
      height={fit ? undefined : height}
      loading={priority || preload ? "eager" : "lazy"}
      decoding="async"
      className={`${fit ? "absolute inset-0 h-full w-full object-contain" : "block h-auto w-full"} ${className}`}
      style={style}
    />
  );
}

/** Quietly fetches the photos on either side, so flipping to them is instant. */
export function PreloadPhotos({ photos, sizes }: { photos: (Props["photo"] | undefined)[]; sizes: string }) {
  return (
    <div hidden aria-hidden>
      {photos.map((p) => p?.src && <PhotoImage key={p.src} photo={{ ...p, alt: "" }} sizes={sizes} fit preload />)}
    </div>
  );
}
