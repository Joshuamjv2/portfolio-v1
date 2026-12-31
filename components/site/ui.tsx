import Image from "next/image";
import type { ReactNode } from "react";
import { accentParts } from "@/lib/site";

const r2Host = (() => {
  try {
    return process.env.NEXT_PUBLIC_R2_PUBLIC_URL ? new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL).host : null;
  } catch {
    return null;
  }
})();

/** next/image for local and R2 images; a plain <img> for any other link so a pasted URL never breaks the page. */
export function SmartImage(props: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean }) {
  const { src, alt, className, sizes = "100vw", priority } = props;
  let optimisable = src.startsWith("/");
  if (!optimisable && r2Host) {
    try {
      optimisable = new URL(src).host === r2Host;
    } catch {}
  }
  if (optimisable) return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full ${className ?? ""}`} />;
}

/** The whole image, never cropped, on a plain white panel. Give it a height or aspect ratio via className. */
export function ImageFrame(props: { src: string; alt: string; className?: string; sizes?: string; priority?: boolean; inset?: string }) {
  const { src, alt, className = "", sizes, priority, inset = "inset-3 md:inset-4" } = props;
  return (
    <div className={`relative bg-photo ${className}`}>
      <div className={`absolute ${inset}`}>
        <SmartImage src={src} alt={alt} sizes={sizes} priority={priority} className="object-contain" />
      </div>
    </div>
  );
}

export function Headline({ text }: { text: string }) {
  return (
    <>
      {accentParts(text).map((p, i) =>
        p.accent ? (
          <span key={i} className="text-accent">
            {p.text}
          </span>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}

/** Renders **bold** inside short strings like experience bullets. */
export function InlineText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold text-fg">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function SectionHeading({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
      <h2 className="font-display text-xl font-semibold tracking-[-0.01em]">{title}</h2>
      {aside}
    </div>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return <span className="rounded-md border border-line-2 px-2.5 py-1 font-mono text-xs text-muted">{children}</span>;
}

export function ArrowUpRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

export function ArrowRight({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
