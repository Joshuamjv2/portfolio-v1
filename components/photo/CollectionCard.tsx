import Link from "next/link";
import type { Collection } from "@/lib/photography";
import { PhotoImage } from "./PhotoImage";

/** One project or series: its cover shown whole, then the title, date and what's inside. */
export function CollectionCard({ item, heading: H = "h3" }: { item: Collection; heading?: "h2" | "h3" }) {
  return (
    <Link href={`/photography/${item.slug}`} className="group flex flex-col gap-3.5">
      <div className="aspect-[4/3] bg-[#F6F5F1] p-4">
        <div className="relative h-full w-full">{item.cover && <PhotoImage photo={item.cover} sizes="(min-width: 1024px) 380px, 50vw" fit />}</div>
      </div>
      <div>
        <H className="font-serif text-2xl leading-tight group-hover:text-[#C2410C]">{item.title}</H>
        <p className="mt-1 font-mono text-xs text-[#5C5E57]">{[item.date, item.summary].filter(Boolean).join(" · ")}</p>
      </div>
    </Link>
  );
}

export function CollectionGrid({ items, heading }: { items: Collection[]; heading?: "h2" | "h3" }) {
  return (
    <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item) => (
        <li key={item.slug}>
          <CollectionCard item={item} heading={heading} />
        </li>
      ))}
    </ul>
  );
}
