import Link from "next/link";
import type { Project } from "@/lib/content/schema";
import { ImageFrame } from "./ui";

/** One project per line: the whole image on white, the name, and what it is. */
export function ProjectRow({ project: p }: { project: Project }) {
  return (
    <li className="border-b border-line">
      <Link href={`/projects/${p.slug}`} className="group flex gap-4 py-5 sm:gap-7">
        {p.image && (
          <ImageFrame src={p.image} alt={p.imageAlt} sizes="200px" inset="inset-1.5" className="h-[72px] w-24 flex-none overflow-hidden rounded-lg border border-line sm:h-[120px] sm:w-[176px]" />
        )}
        <div className="min-w-0 self-center">
          <h3 className="font-semibold group-hover:text-accent sm:text-lg">{p.title}</h3>
          <p className="mt-1 max-w-[560px] text-[15px] leading-relaxed text-muted">{p.summary}</p>
          <p className="mt-1.5 text-sm text-faint">{p.kicker}</p>
        </div>
      </Link>
    </li>
  );
}

/** The rest of the projects, one quiet line each. */
export function ProjectLine({ project: p }: { project: Project }) {
  return (
    <li className="border-b border-line">
      <Link href={`/projects/${p.slug}`} className="group grid gap-x-10 gap-y-1 py-4 md:grid-cols-[220px_1fr]">
        <h4 className="font-semibold group-hover:text-accent">{p.title}</h4>
        <p className="max-w-[640px] text-[15px] leading-relaxed text-muted">{p.summary}</p>
      </Link>
    </li>
  );
}
