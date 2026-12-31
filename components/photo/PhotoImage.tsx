import Image from "next/image";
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

/** The whole photo at its own shape, never cropped. Uses its saved size to reserve space while loading. */
export function PhotoImage({ photo, sizes = "100vw", priority, className = "", maxHeight, fit }: { photo: Pick<Photo, "src" | "alt" | "width" | "height">; sizes?: string; priority?: boolean; className?: string; maxHeight?: string; fit?: boolean }) {
  // fit: fill a fixed box and show the whole photo inside it (object-contain, so nothing is cropped)
  if (fit) {
    return optimisable(photo.src) ? (
      <Image src={photo.src} alt={photo.alt} fill sizes={sizes} priority={priority} className={`object-contain ${className}`} />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={photo.src} alt={photo.alt} loading={priority ? "eager" : "lazy"} decoding="async" className={`absolute inset-0 h-full w-full object-contain ${className}`} />
    );
  }
  const style = maxHeight ? { maxHeight, width: "auto", maxWidth: "100%" } : undefined;
  if (photo.width && photo.height && optimisable(photo.src)) {
    return (
      <Image
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        sizes={sizes}
        priority={priority}
        className={`block h-auto ${maxHeight ? "" : "w-full"} ${className}`}
        style={style}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photo.src} alt={photo.alt} loading={priority ? "eager" : "lazy"} decoding="async" className={`block h-auto ${maxHeight ? "" : "w-full"} ${className}`} style={style} />
  );
}
