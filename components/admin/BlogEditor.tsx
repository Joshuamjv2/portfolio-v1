"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { Post } from "@/lib/content/schema";
import { ImageField, slugify, TextArea, TextField, Toggle, uploadImage } from "./fields";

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

const today = () => new Date().toISOString().slice(0, 10);

export const newPost = (): Post => ({
  slug: `new-post-${Math.random().toString(36).slice(2, 7)}`,
  title: "New post",
  excerpt: "",
  tag: "",
  date: today(),
  published: false,
  cover: "",
  coverAlt: "",
  seoTitle: "",
  seoDescription: "",
  body: "",
});

export function BlogEditor({ posts, onChange }: { posts: Post[]; onChange: (p: Post[]) => void }) {
  const sorted = [...posts].map((p, i) => ({ p, i })).sort((a, b) => b.p.date.localeCompare(a.p.date));
  const [selected, setSelected] = useState<number | null>(sorted[0]?.i ?? null);
  const post = selected !== null ? posts[selected] : null;

  const update = (patch: Partial<Post>) => {
    if (selected === null) return;
    onChange(posts.map((p, i) => (i === selected ? { ...p, ...patch } : p)));
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
      <aside className="flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            onChange([...posts, newPost()]);
            setSelected(posts.length);
          }}
          className="rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-ink"
        >
          + New post
        </button>
        <ul className="flex flex-col gap-1.5">
          {sorted.map(({ p, i }) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => setSelected(i)}
                aria-current={selected === i}
                className={`w-full rounded-lg border px-3 py-2.5 text-left ${selected === i ? "border-accent bg-raised" : "border-line-2 bg-panel hover:border-line-3"}`}
              >
                <span className="block truncate text-sm font-medium">{p.title || "Untitled"}</span>
                <span className="mt-0.5 flex gap-2 font-mono text-[11px]">
                  <span className={p.published ? "text-live" : "text-faint"}>{p.published ? "published" : "draft"}</span>
                  <span className="text-faint">{p.date}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {post ? (
        <PostForm
          key={selected}
          post={post}
          update={update}
          onDelete={() => {
            if (!confirm(`Delete “${post.title}”? This takes effect when you save.`)) return;
            onChange(posts.filter((_, i) => i !== selected));
            setSelected(null);
          }}
          slugTaken={(slug) => posts.some((p, i) => i !== selected && p.slug === slug)}
        />
      ) : (
        <p className="rounded-xl border border-line-2 bg-panel p-8 text-muted">Pick a post on the left, or start a new one.</p>
      )}
    </div>
  );
}

function PostForm({ post, update, onDelete, slugTaken }: { post: Post; update: (p: Partial<Post>) => void; onDelete: () => void; slugTaken: (s: string) => boolean }) {
  const [tab, setTab] = useState<"write" | "preview" | "split">("split");
  const [autoSlug, setAutoSlug] = useState(post.slug.startsWith("new-post-"));
  const [uploading, setUploading] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const insert = (before: string, after = "", placeholder = "") => {
    const el = bodyRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e, value } = el;
    const selectedText = value.slice(s, e) || placeholder;
    const next = value.slice(0, s) + before + selectedText + after + value.slice(e);
    update({ body: next });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + before.length, s + before.length + selectedText.length);
    });
  };

  const seoTitle = post.seoTitle || post.title;
  const seoDesc = post.seoDescription || post.excerpt;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle label={post.published ? "Published" : "Draft"} help={post.published ? "Visible on the site after you save" : "Only you can see this"} checked={post.published} onChange={(v) => update({ published: v })} />
        <div className="flex gap-2">
          {post.published && (
            <a href={`/blog/${post.slug}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line-3 px-3 py-2 text-sm hover:border-fg/40">
              View live ↗
            </a>
          )}
          <button type="button" onClick={onDelete} className="rounded-lg px-3 py-2 text-sm text-faint hover:text-accent-2">
            Delete post
          </button>
        </div>
      </div>

      <TextField
        label="Title"
        value={post.title}
        onChange={(v) => update(autoSlug ? { title: v, slug: slugify(v) || post.slug } : { title: v })}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextField
            label="URL slug"
            value={post.slug}
            help={slugTaken(post.slug) ? "⚠ Another post already uses this slug" : `yoursite.com/blog/${post.slug}`}
            onChange={(v) => {
              setAutoSlug(false);
              update({ slug: slugify(v) });
            }}
          />
        </div>
        <TextField label="Date" type="date" value={post.date} onChange={(v) => update({ date: v })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <TextArea label="Excerpt" rows={2} value={post.excerpt} onChange={(v) => update({ excerpt: v })} help="One or two sentences. Shown in lists and used as the search description." />
        </div>
        <TextField label="Tag" value={post.tag} placeholder="IoT, Frontend…" onChange={(v) => update({ tag: v })} />
      </div>
      <ImageField label="Cover image (optional)" value={post.cover} folder="blog" onChange={(v) => update({ cover: v })} />
      {post.cover && <TextField label="Cover alt text" value={post.coverAlt} onChange={(v) => update({ coverAlt: v })} help="Describe the image for screen readers and Google Images" />}

      {/* Editor */}
      <div className="overflow-hidden rounded-xl border border-line-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-panel px-3 py-2">
          <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Formatting">
            {FORMATS.map(([label, before, after, placeholder]) => (
              <button key={label} type="button" onClick={() => insert(before, after, placeholder)} className="rounded-md px-2.5 py-1.5 font-mono text-xs text-muted hover:bg-raised hover:text-fg">
                {label}
              </button>
            ))}
            <button type="button" disabled={uploading} onClick={() => fileRef.current?.click()} className="rounded-md px-2.5 py-1.5 font-mono text-xs text-muted hover:bg-raised hover:text-fg disabled:opacity-50">
              {uploading ? "Uploading…" : "Image"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                setUploading(true);
                try {
                  const url = await uploadImage(file, "blog");
                  insert(`\n![`, `](${url})\n`, "Describe the image");
                } catch (err) {
                  alert(err instanceof Error ? err.message : "Upload failed");
                } finally {
                  setUploading(false);
                }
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
        <div className={`grid ${tab === "split" ? "lg:grid-cols-2" : ""}`}>
          {tab !== "preview" && (
            <textarea
              ref={bodyRef}
              aria-label="Post body (Markdown)"
              value={post.body}
              onChange={(e) => update({ body: e.target.value })}
              placeholder="Write in Markdown…"
              className="min-h-[520px] resize-y bg-ink p-4 font-mono text-sm leading-relaxed text-fg focus:outline-none"
            />
          )}
          {tab !== "write" && (
            <div className="prose-post max-h-[720px] min-h-[520px] overflow-y-auto border-line bg-ink/60 p-6 lg:border-l">
              <h1 className="mb-6 font-display text-3xl font-semibold text-fg">{post.title}</h1>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.body || "_Nothing written yet._"}</ReactMarkdown>
            </div>
          )}
        </div>
      </div>
      <p className="font-mono text-xs text-faint">{post.body.trim() ? post.body.trim().split(/\s+/).length : 0} words · Markdown supported</p>

      {/* SEO */}
      <details className="rounded-xl border border-line-2 bg-panel p-4" open>
        <summary className="cursor-pointer font-semibold">Search & social preview</summary>
        <div className="mt-4 flex flex-col gap-4">
          <TextField label="SEO title (optional)" value={post.seoTitle} onChange={(v) => update({ seoTitle: v })} help={`${seoTitle.length}/60 characters recommended`} />
          <div className="flex flex-col gap-1.5">
            <TextArea label="SEO description (optional)" rows={2} value={post.seoDescription} onChange={(v) => update({ seoDescription: v })} />
            <p className={`text-xs ${seoDesc.length > 160 ? "text-accent-2" : "text-faint"}`}>{seoDesc.length}/160 characters recommended · falls back to the excerpt</p>
          </div>
          <div className="rounded-lg bg-white p-4 font-sans">
            <p className="text-xs text-[#4d5156]">yoursite.com › blog › {post.slug}</p>
            <p className="mt-1 truncate text-lg text-[#1a0dab]">{seoTitle}</p>
            <p className="line-clamp-2 text-sm text-[#4d5156]">{seoDesc || "Add an excerpt so Google has something to show here."}</p>
          </div>
        </div>
      </details>
    </div>
  );
}
