"use client";

import { useState } from "react";
import type { Photo, PhotoProject, Post } from "@/lib/content/schema";
import { ImageField, SelectField, slugify, TextArea, TextField, Toggle } from "./fields";
import { MarkdownEditor } from "./MarkdownEditor";

const today = () => new Date().toISOString().slice(0, 10);

export const newPost = (photoProject = ""): Post => ({
  slug: `new-post-${Math.random().toString(36).slice(2, 7)}`,
  title: "New post",
  excerpt: "",
  tag: "",
  date: today(),
  published: false,
  cover: "",
  coverAlt: "",
  photoProject,
  seoTitle: "",
  seoDescription: "",
  body: "",
});

export function BlogEditor({ posts, onChange, photos, projects, start }: { posts: Post[]; onChange: (p: Post[]) => void; photos: Photo[]; projects: PhotoProject[]; start: number | null }) {
  const sorted = [...posts].map((p, i) => ({ p, i })).sort((a, b) => b.p.date.localeCompare(a.p.date));
  const [selected, setSelected] = useState<number | null>(start ?? sorted[0]?.i ?? null);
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
                {p.photoProject && <span className="mt-0.5 block truncate text-xs text-muted">{projects.find((x) => x.slug === p.photoProject)?.title ?? "Project was removed"}</span>}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      {post ? (
        <PostForm
          key={selected}
          post={post}
          photos={photos}
          projects={projects}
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

function PostForm({ post, photos, projects, update, onDelete, slugTaken }: { post: Post; photos: Photo[]; projects: PhotoProject[]; update: (p: Partial<Post>) => void; onDelete: () => void; slugTaken: (s: string) => boolean }) {
  const [autoSlug, setAutoSlug] = useState(post.slug.startsWith("new-post-"));

  const path = post.photoProject ? `/photography/${post.photoProject}/journal/${post.slug}` : `/blog/${post.slug}`;
  const missing = post.photoProject && !projects.some((x) => x.slug === post.photoProject);
  const seoTitle = post.seoTitle || post.title;
  const seoDesc = post.seoDescription || post.excerpt;

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Toggle label={post.published ? "Published" : "Draft"} help={post.published ? "Visible on the site after you save" : "Only you can see this"} checked={post.published} onChange={(v) => update({ published: v })} />
        <div className="flex gap-2">
          {post.published && (
            <a href={path} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-line-3 px-3 py-2 text-sm hover:border-fg/40">
              View live ↗
            </a>
          )}
          <button type="button" onClick={onDelete} className="rounded-lg px-3 py-2 text-sm text-faint hover:text-accent-2">
            Delete post
          </button>
        </div>
      </div>

      {(projects.length > 0 || post.photoProject) && (
        <SelectField
          label="Where it appears"
          value={post.photoProject}
          options={["", ...projects.map((x) => x.slug), ...(missing ? [post.photoProject] : [])]}
          names={{ "": "Blog", ...Object.fromEntries(projects.map((x) => [x.slug, `Photo project: ${x.title}`])), ...(missing ? { [post.photoProject]: "Project was removed: choose another" } : {}) }}
          onChange={(v) => update({ photoProject: v })}
          help={post.photoProject ? "Shown in this project's Journal on your photography site, not in the blog." : "Choose a photo project to make this one of its articles."}
        />
      )}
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
            help={slugTaken(post.slug) ? "⚠ Another post already uses this slug" : path}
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

      <MarkdownEditor label="Writing" title={post.title} value={post.body} onChange={(body) => update({ body })} photos={photos} folder="blog" />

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
            <p className="text-xs text-[#4d5156]">yoursite.com{path.replaceAll("/", " › ")}</p>
            <p className="mt-1 truncate text-lg text-[#1a0dab]">{seoTitle}</p>
            <p className="line-clamp-2 text-sm text-[#4d5156]">{seoDesc || "Add an excerpt so Google has something to show here."}</p>
          </div>
        </div>
      </details>
    </div>
  );
}
