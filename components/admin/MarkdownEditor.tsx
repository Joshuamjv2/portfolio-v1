"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CAPTION_HINT as CAPTION, imageComponents } from "@/components/MarkdownImages";
import { PhotoImage } from "@/components/photo/PhotoImage";
import type { Photo } from "@/lib/content/schema";
import { localCopy, uploadImage, type UploadFolder } from "./fields";

const FORMATS: [string, string, string, string][] = [
  ["H2", "\n## ", "", "Heading"],
  ["H3", "\n### ", "", "Heading"],
  ["B", "**", "**", "bold"],
  ["I", "_", "_", "italic"],
  ["Link", "[", "](https://)", "text"],
  ["• List", "\n- ", "", "item"],
  ["Quote", "\n> ", "", "quote"],
  ["Code", "\n```ts\n", "\n```\n", "code"],
];

const clean = (s: string) => s.replace(/"/g, "”").replace(/[[\]]/g, "").replace(/\s+/g, " ").trim();

async function sizeTag(url: string) {
  const img = new window.Image();
  img.src = localCopy(url);
  try {
    await img.decode();
    return `#${img.naturalWidth}x${img.naturalHeight}`;
  } catch {
    return "";
  }
}

/** Markdown writing with a toolbar, a live preview, and captioned pictures from uploads or the photo gallery. */
export function MarkdownEditor({ label, title, value, onChange, photos, folder }: { label: string; title: string; value: string; onChange: (v: string) => void; photos: Photo[]; folder: UploadFolder }) {
  const [tab, setTab] = useState<"write" | "preview" | "split">("split");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [picking, setPicking] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const latest = useRef(value); // uploads finish later: never overwrite what was typed meanwhile
  const caret = useRef(value.length);
  useEffect(() => {
    latest.current = value;
  }, [value]);

  const components = useMemo(() => imageComponents(new Map(photos.map((p) => [p.src, p])), localCopy), [photos]);

  const put = (next: string, from: number, to: number) => {
    latest.current = next;
    caret.current = to;
    onChange(next);
    requestAnimationFrame(() => {
      bodyRef.current?.focus();
      bodyRef.current?.setSelectionRange(from, to);
    });
  };

  const insert = (before: string, after: string, placeholder: string) => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    const text = latest.current;
    const selected = text.slice(s, e) || placeholder;
    put(text.slice(0, s) + before + selected + after + text.slice(e), s + before.length, s + before.length + selected.length);
  };

  /** Adds pictures as their own block. Several at once sit side by side. */
  const insertPictures = (lines: string[]) => {
    const text = latest.current;
    const at = Math.min(bodyRef.current?.selectionEnd ?? caret.current, text.length); // the box keeps its cursor while you click elsewhere
    const head = text.slice(0, at).replace(/\s+$/, "");
    const tail = text.slice(at).replace(/^\s+/, "");
    const block = lines.join("\n");
    const start = head ? head.length + 2 : 0;
    const next = `${head}${head ? "\n\n" : ""}${block}\n\n${tail}`;
    const caption = block.indexOf(CAPTION);
    if (caption >= 0) put(next, start + caption, start + caption + CAPTION.length);
    else put(next, start + block.length + 2, start + block.length + 2);
  };

  const words = value.trim() ? value.trim().split(/\s+/).length : 0;
  const tool = "rounded-md px-2.5 py-1.5 font-mono text-xs text-muted hover:bg-raised hover:text-fg disabled:opacity-50";

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <div className="overflow-hidden rounded-xl border border-line-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2">
          <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
            {FORMATS.map(([name, before, after, placeholder]) => (
              <button key={name} type="button" onClick={() => insert(before, after, placeholder)} className={tool}>
                {name}
              </button>
            ))}
            <button type="button" disabled={Boolean(busy)} onClick={() => fileRef.current?.click()} className={tool}>
              {busy || "Upload pictures"}
            </button>
            {photos.length > 0 && (
              <button type="button" onClick={() => setPicking((x) => !x)} aria-expanded={picking} className={tool}>
                From my photos
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              multiple
              aria-label={`Upload pictures into ${label}`}
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="hidden"
              onChange={async (e) => {
                const files = [...(e.target.files ?? [])];
                e.target.value = "";
                setError("");
                const lines: string[] = [];
                try {
                  for (const [i, file] of files.entries()) {
                    setBusy(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
                    const url = await uploadImage(file, folder);
                    lines.push(`![](${url}${await sizeTag(url)} "${CAPTION}")`);
                  }
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Upload failed");
                } finally {
                  setBusy("");
                }
                if (lines.length) insertPictures(lines); // keep the ones that made it
              }}
            />
          </div>
          <div className="flex gap-1 rounded-lg border border-line bg-ink p-0.5" role="tablist" aria-label="Editor view">
            {(["write", "split", "preview"] as const).map((t) => (
              <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-md px-2.5 py-1 text-xs capitalize ${tab === t ? "bg-fg text-ink" : "text-muted"}`}>
                {t}
              </button>
            ))}
          </div>
        </div>
        {picking && (
          <div className="border-b border-line bg-panel p-3">
            <p className="mb-2 text-xs text-faint">Click a photo to add it where your cursor is. Its title becomes the caption, which you can change.</p>
            <ul className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">
              {photos
                .filter((p) => p.src)
                .map((p, i) => (
                  <li key={i}>
                    <button
                      type="button"
                      title={p.caption || p.alt || "Untitled"}
                      aria-label={`Insert ${p.caption || p.alt || "photo"}`}
                      onClick={() => {
                        insertPictures([`![${clean(p.alt)}](${p.src} "${clean(p.caption) || CAPTION}")`]);
                        setPicking(false);
                      }}
                      className="relative block h-20 w-28 rounded-md border border-line-2 bg-white hover:border-accent"
                    >
                      <PhotoImage photo={{ ...p, src: localCopy(p.src), alt: "" }} sizes="112px" fit className="p-1" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
        <div className={`grid ${tab === "split" ? "lg:grid-cols-2" : ""}`}>
          {tab !== "preview" && (
            <textarea
              ref={bodyRef}
              aria-label={label}
              value={value}
              onChange={(e) => {
                caret.current = e.target.selectionEnd;
                onChange(e.target.value);
              }}
              onSelect={(e) => {
                caret.current = e.currentTarget.selectionEnd;
              }}
              placeholder="Write here. Use H2 for sections."
              className="min-h-[520px] resize-y bg-ink p-4 font-mono text-sm leading-relaxed text-fg focus:outline-none"
            />
          )}
          {tab !== "write" && (
            <div className="prose-post max-h-[720px] min-h-[520px] overflow-y-auto border-line bg-ink/60 p-6 lg:border-l">
              <p className="mb-6 font-display text-3xl font-semibold text-fg">{title}</p>
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
                {value || "_Nothing written yet._"}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-accent-2">{error}</p>}
      <p className="mt-2 text-xs text-faint">{words} words · The caption is the text in quotes. Put pictures on neighbouring lines to show them side by side, or leave an empty line between them.</p>
    </div>
  );
}
