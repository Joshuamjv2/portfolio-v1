"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { logout, saveContent } from "@/app/admin/actions";
import type { Content } from "@/lib/content/schema";
import { BlogEditor } from "./BlogEditor";
import { ImageField, LinesField, ListEditor, SelectField, slugify, TextArea, TextField, Toggle, localCopy } from "./fields";

const TABS = [
  { id: "blog", label: "Blog" },
  { id: "profile", label: "Profile & hero" },
  { id: "seo", label: "SEO" },
  { id: "stats", label: "Highlights" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "toolbox", label: "Toolbox" },
  { id: "photos", label: "Photos" },
  { id: "photography", label: "Photography page" },
  { id: "music", label: "On repeat" },
  { id: "books", label: "Books" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export function Dashboard({ initial, r2Problem }: { initial: Content; r2Problem: string }) {
  const r2Ready = !r2Problem;
  const [content, setContent] = useState(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [tab, setTab] = useState<Tab>("blog");
  const [status, setStatus] = useState<{ tone: "ok" | "error" | "info"; text: string } | null>(null);
  const [pending, start] = useTransition();
  const dirty = useMemo(() => JSON.stringify(content) !== saved, [content, saved]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () =>
    start(async () => {
      setStatus({ tone: "info", text: "Saving…" });
      const res = await saveContent(content);
      if (res.ok) {
        setSaved(JSON.stringify(content));
        setStatus({ tone: "ok", text: `Saved at ${new Date(res.savedAt).toLocaleTimeString()}. The site is updated.` });
      } else setStatus({ tone: "error", text: res.error });
    });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !pending) save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const set = <K extends keyof Content>(key: K, value: Content[K]) => setContent((c) => ({ ...c, [key]: value }));
  // Saves each photo's pixel size so pages can reserve the right space without cropping.
  const sizePhoto = useCallback(
    (src: string, found: { width: number; height: number; blur: string }) =>
      setContent((c) => ({ ...c, photos: c.photos.map((p) => (p.src === src ? { ...p, ...found } : p)) })),
    [],
  );
  const seriesOptions = ["", ...content.series.map((x) => x.slug)];
  const profile = content.profile;
  const setProfile = (patch: Partial<Content["profile"]>) => set("profile", { ...profile, ...patch });

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-5 py-3">
          <div className="flex items-center gap-3">
            <p className="font-display text-lg font-semibold">Admin</p>
            <a href="/" target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-faint hover:text-fg">
              view site ↗
            </a>
            <a href="/admin/workout" className="rounded-md border border-line-3 px-2.5 py-1 font-mono text-xs hover:border-fg/40">
              Workout
            </a>
            <a href="/admin/workout/edit" className="font-mono text-xs text-faint hover:text-fg">
              edit workout
            </a>
          </div>
          <div className="flex items-center gap-3">
            {status && (
              <p role="status" className={`max-w-[420px] text-sm ${status.tone === "error" ? "text-accent-2" : status.tone === "ok" ? "text-live" : "text-muted"}`}>
                {status.text}
              </p>
            )}
            {dirty && !status?.text.startsWith("Saving") && <span className="font-mono text-xs text-accent-2">unsaved changes</span>}
            <button
              type="button"
              onClick={save}
              disabled={!dirty || pending || !r2Ready}
              className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-ink disabled:opacity-40"
              title="Ctrl/⌘ + S"
            >
              {pending ? "Saving…" : "Save & publish"}
            </button>
            <form action={logout}>
              <button type="submit" className="rounded-lg border border-line-3 px-3 py-2.5 text-sm hover:border-fg/40">
                Log out
              </button>
            </form>
          </div>
        </div>
      </header>

      {!r2Ready && (
        <div className="mx-auto mt-4 max-w-[1400px] px-5">
          <p className="rounded-xl border border-warn-line bg-raised px-4 py-3 text-sm text-accent-2">
            {r2Problem} Until then you can look around, but not save or upload.
          </p>
        </div>
      )}

      <div className="mx-auto grid max-w-[1400px] gap-8 px-5 py-8 md:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Sections" className="md:sticky md:top-24 md:self-start">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {TABS.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setTab(t.id)}
                  aria-current={tab === t.id}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm whitespace-nowrap ${tab === t.id ? "bg-raised font-semibold text-fg" : "text-muted hover:text-fg"}`}
                >
                  {t.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <section className="min-w-0">
          {tab === "blog" && (
            <Panel title="Blog" hint="Write in Markdown. Drafts stay private until you switch them to published and save.">
              <BlogEditor posts={content.posts} onChange={(v) => set("posts", v)} />
            </Panel>
          )}

          {tab === "profile" && (
            <Panel title="Profile & hero" hint="The top of your homepage, the contact section and your links.">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Full name" value={profile.name} onChange={(v) => setProfile({ name: v })} />
                <TextField label="Short name (next to logo)" value={profile.shortName} onChange={(v) => setProfile({ shortName: v })} />
                <TextField label="Role" value={profile.role} onChange={(v) => setProfile({ role: v })} />
                <TextField label="Location" value={profile.location} onChange={(v) => setProfile({ location: v })} />
                <TextField label="Timezone" value={profile.timezone} onChange={(v) => setProfile({ timezone: v })} />
                <TextField label="Availability badge text" value={profile.availability} onChange={(v) => setProfile({ availability: v })} />
              </div>
              <Toggle label="Show the availability badge" checked={profile.available} onChange={(v) => setProfile({ available: v })} />
              <TextArea label="Headline" rows={2} value={profile.headline} onChange={(v) => setProfile({ headline: v })} help="Wrap words in *asterisks* to colour them orange." />
              <TextArea label="Intro paragraph" rows={4} value={profile.intro} onChange={(v) => setProfile({ intro: v })} />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Email" type="email" value={profile.email} onChange={(v) => setProfile({ email: v })} />
                <TextField label="Résumé link" value={profile.resumeUrl} onChange={(v) => setProfile({ resumeUrl: v })} />
                <TextField label="GitHub" value={profile.github} onChange={(v) => setProfile({ github: v })} />
                <TextField label="LinkedIn" value={profile.linkedin} onChange={(v) => setProfile({ linkedin: v })} />
                <TextField label="X" value={profile.x} onChange={(v) => setProfile({ x: v })} />
              </div>
              <TextField
                label="Photography link"
                value={profile.photographyUrl}
                onChange={(v) => setProfile({ photographyUrl: v })}
                help="Where “See all photography” goes. Keep /photography for now, or use your subdomain later (e.g. https://photos.yourdomain.com)."
              />
              <TextField label="Contact headline" value={profile.contactHeadline} onChange={(v) => setProfile({ contactHeadline: v })} />
              <TextArea label="Contact text" rows={2} value={profile.contactText} onChange={(v) => setProfile({ contactText: v })} />
            </Panel>
          )}

          {tab === "seo" && (
            <Panel title="SEO" hint="What Google and link previews show for your homepage. Each post and project has its own.">
              <TextField label="Site title" value={content.seo.title} onChange={(v) => set("seo", { ...content.seo, title: v })} help={`${content.seo.title.length}/60 characters recommended`} />
              <TextArea
                label="Site description"
                rows={3}
                value={content.seo.description}
                onChange={(v) => set("seo", { ...content.seo, description: v })}
                help={`${content.seo.description.length}/160 characters recommended`}
              />
              <LinesField label="Keywords" commaSeparated value={content.seo.keywords} onChange={(v) => set("seo", { ...content.seo, keywords: v })} />
              <div className="rounded-lg bg-white p-4">
                <p className="text-xs text-[#4d5156]">yoursite.com</p>
                <p className="mt-1 truncate text-lg text-[#1a0dab]">{content.seo.title}</p>
                <p className="line-clamp-2 text-sm text-[#4d5156]">{content.seo.description}</p>
              </div>
            </Panel>
          )}

          {tab === "stats" && (
            <Panel title="Highlights" hint="The numbers strip under the hero. Up to 6; 4 looks best.">
              <ListEditor
                items={content.stats}
                onChange={(v) => set("stats", v)}
                max={6}
                title={(s) => `${s.value} ${s.label}`}
                make={() => ({ value: "", label: "" })}
                addLabel="Add highlight"
                render={(s, u) => (
                  <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                    <TextField label="Number" value={s.value} onChange={(v) => u({ value: v })} />
                    <TextField label="Label" value={s.label} onChange={(v) => u({ label: v })} />
                  </div>
                )}
              />
            </Panel>
          )}

          {tab === "experience" && (
            <Panel title="Experience" hint="Newest first. Wrap words in **double asterisks** to bold them.">
              <ListEditor
                items={content.experience}
                onChange={(v) => set("experience", v)}
                title={(j) => `${j.company} · ${j.period}`}
                make={() => ({ company: "", url: "", period: "", role: "", bullets: [], tags: [] })}
                addLabel="Add role"
                render={(j, u) => (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField label="Company" value={j.company} onChange={(v) => u({ company: v })} />
                      <TextField label="Company website" value={j.url} onChange={(v) => u({ url: v })} />
                      <TextField label="Period" value={j.period} placeholder="Oct 2024 — Present" onChange={(v) => u({ period: v })} />
                      <TextField label="Role" value={j.role} onChange={(v) => u({ role: v })} />
                    </div>
                    <LinesField label="Achievements" rows={6} value={j.bullets} onChange={(v) => u({ bullets: v })} />
                    <LinesField label="Tags" commaSeparated value={j.tags} onChange={(v) => u({ tags: v })} />
                  </>
                )}
              />
            </Panel>
          )}

          {tab === "projects" && (
            <Panel title="Projects" hint="Each project gets its own case-study page. Empty case-study sections are hidden.">
              <ListEditor
                items={content.projects}
                onChange={(v) => set("projects", v)}
                title={(p) => `${p.title}${p.featured ? " ★" : ""}`}
                make={() => ({
                  slug: `project-${Math.random().toString(36).slice(2, 6)}`,
                  title: "New project",
                  kicker: "",
                  summary: "",
                  image: "",
                  imageAlt: "",
                  stack: [],
                  live: "",
                  github: "",
                  featured: false,
                  role: "",
                  timeline: "",
                  problem: "",
                  built: [],
                  outcomes: [],
                  quote: "",
                  quoteBy: "",
                  differently: "",
                })}
                addLabel="Add project"
                render={(p, u) => (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField label="Title" value={p.title} onChange={(v) => u({ title: v })} />
                      <TextField label="URL slug" value={p.slug} onChange={(v) => u({ slug: slugify(v) })} help={`/projects/${p.slug}`} />
                      <TextField label="Kicker" value={p.kicker} placeholder="Client work · New Jersey" onChange={(v) => u({ kicker: v })} />
                      <TextField label="Your role" value={p.role} onChange={(v) => u({ role: v })} />
                      <TextField label="Live link" value={p.live} onChange={(v) => u({ live: v })} />
                      <TextField label="Code link" value={p.github} onChange={(v) => u({ github: v })} />
                      <TextField label="Timeline" value={p.timeline} placeholder="2024 — 2025" onChange={(v) => u({ timeline: v })} />
                    </div>
                    <Toggle label="Featured" help="Shown with a picture on the homepage. The rest go under “More projects”." checked={p.featured} onChange={(v) => u({ featured: v })} />
                    <TextArea label="Summary" rows={3} value={p.summary} onChange={(v) => u({ summary: v })} />
                    <LinesField label="Stack" commaSeparated value={p.stack} onChange={(v) => u({ stack: v })} />
                    <ImageField label="Cover image" value={p.image} folder="projects" onChange={(v) => u({ image: v })} />
                    <TextField label="Cover alt text" value={p.imageAlt} onChange={(v) => u({ imageAlt: v })} />
                    <h3 className="mt-2 font-display text-lg font-semibold">Case study</h3>
                    <TextArea label="The problem" rows={4} value={p.problem} onChange={(v) => u({ problem: v })} />
                    <p className="text-sm font-medium text-muted">What I built</p>
                    <ListEditor
                      items={p.built}
                      onChange={(v) => u({ built: v })}
                      max={12}
                      title={(b) => b.title}
                      make={() => ({ title: "", text: "" })}
                      addLabel="Add piece"
                      render={(b, ub) => (
                        <>
                          <TextField label="Title" value={b.title} onChange={(v) => ub({ title: v })} />
                          <TextArea label="Description" rows={2} value={b.text} onChange={(v) => ub({ text: v })} />
                        </>
                      )}
                    />
                    <p className="text-sm font-medium text-muted">Results</p>
                    <ListEditor
                      items={p.outcomes}
                      onChange={(v) => u({ outcomes: v })}
                      max={6}
                      title={(o) => `${o.value} ${o.label}`}
                      make={() => ({ value: "", label: "" })}
                      addLabel="Add result"
                      render={(o, uo) => (
                        <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
                          <TextField label="Number" value={o.value} onChange={(v) => uo({ value: v })} />
                          <TextField label="Label" value={o.label} onChange={(v) => uo({ label: v })} />
                        </div>
                      )}
                    />
                    <TextArea label="Client quote" rows={2} value={p.quote} onChange={(v) => u({ quote: v })} />
                    <TextField label="Quote by" value={p.quoteBy} onChange={(v) => u({ quoteBy: v })} />
                    <TextArea label="What I'd do differently" rows={3} value={p.differently} onChange={(v) => u({ differently: v })} />
                  </>
                )}
              />
            </Panel>
          )}

          {tab === "toolbox" && (
            <Panel title="Toolbox" hint="Groups of tools shown on the homepage.">
              <ListEditor
                items={content.toolbox}
                onChange={(v) => set("toolbox", v)}
                max={10}
                title={(g) => g.group}
                make={() => ({ group: "", items: [] })}
                addLabel="Add group"
                render={(g, u) => (
                  <>
                    <TextField label="Group name" value={g.group} onChange={(v) => u({ group: v })} />
                    <LinesField label="Tools" commaSeparated value={g.items} onChange={(v) => u({ items: v })} />
                  </>
                )}
              />
            </Panel>
          )}

          {tab === "photos" && (
            <Panel title="Photos" hint="These show in the homepage photo carousel, in this order, and on /photography. Photos are never cropped. Images upload to your Cloudflare R2 bucket.">
              <ListEditor
                items={content.photos}
                onChange={(v) => set("photos", v)}
                title={(p) => p.caption || p.alt}
                make={() => ({ src: "", alt: "", caption: "", story: "", series: "", place: "", year: "", camera: "", lens: "", settings: "", width: 0, height: 0, blur: "" })}
                addLabel="Add photo"
                render={(p, u) => (
                  <>
                    <ImageField label="Photo" value={p.src} folder="photos" onChange={(v) => u({ src: v, width: 0, height: 0, blur: "" })} />
                    <SizeProbe src={p.src} width={p.width} height={p.height} blur={p.blur} onFound={sizePhoto} />
                    <TextField label="Alt text" value={p.alt} onChange={(v) => u({ alt: v })} help="Describe what's in the photo" />
                    <TextField label="Title / caption" value={p.caption} onChange={(v) => u({ caption: v })} />
                    <TextArea label="The story" rows={3} value={p.story} onChange={(v) => u({ story: v })} help="A few lines shown beside the photo: where, when, what was happening." />
                    <div className="grid gap-4 sm:grid-cols-3">
                      <SelectField label="Series" value={p.series} options={seriesOptions} onChange={(v) => u({ series: v })} />
                      <TextField label="Place" value={p.place} onChange={(v) => u({ place: v })} />
                      <TextField label="Year" value={p.year} onChange={(v) => u({ year: v })} />
                      <TextField label="Camera" value={p.camera} onChange={(v) => u({ camera: v })} />
                      <TextField label="Lens" value={p.lens} onChange={(v) => u({ lens: v })} />
                      <TextField label="Settings" value={p.settings} placeholder="f/2.8 · 1/1000 s · ISO 200" onChange={(v) => u({ settings: v })} />
                    </div>
                  </>
                )}
              />
            </Panel>
          )}

          {tab === "photography" && (
            <>
              <Panel title="Photography page" hint="Your separate photography site at /photography. It's always light, with photos on white.">
                <TextArea label="Intro" rows={2} value={content.photography.intro} onChange={(v) => set("photography", { ...content.photography, intro: v })} help="One or two lines beside the big title." />
                <TextArea label="About" rows={5} value={content.photography.about} onChange={(v) => set("photography", { ...content.photography, about: v })} />
                <ImageField label="Portrait (optional)" value={content.photography.portrait} folder="photos" onChange={(v) => set("photography", { ...content.photography, portrait: v })} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField label="Camera" value={content.photography.camera} onChange={(v) => set("photography", { ...content.photography, camera: v })} />
                  <TextField label="Favourite lens" value={content.photography.lens} onChange={(v) => set("photography", { ...content.photography, lens: v })} />
                  <TextField label="Instagram link" value={content.photography.instagram} onChange={(v) => set("photography", { ...content.photography, instagram: v })} />
                  <TextField label="Contact line" value={content.photography.contactLine} onChange={(v) => set("photography", { ...content.photography, contactLine: v })} />
                </div>
              </Panel>
              <Panel title="Series" hint="Group photos into sets. Pick a photo's series on the Photos tab. The first photo is the cover unless you choose one.">
                <ListEditor
                  items={content.series}
                  onChange={(v) => set("series", v)}
                  max={60}
                  title={(x) => `${x.title} · ${content.photos.filter((p) => p.series === x.slug).length} photos`}
                  make={() => ({ slug: `series-${content.series.length + 1}`, title: "New series", description: "", cover: "" })}
                  addLabel="Add series"
                  render={(x, u) => (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <TextField label="Title" value={x.title} onChange={(v) => u({ title: v })} />
                        <TextField
                          label="URL slug"
                          value={x.slug}
                          onChange={(v) => {
                            const slug = slugify(v);
                            // Keep photos attached when the slug changes.
                            setContent((c) => ({
                              ...c,
                              series: c.series.map((s) => (s.slug === x.slug ? { ...s, slug } : s)),
                              photos: c.photos.map((p) => (p.series === x.slug ? { ...p, series: slug } : p)),
                            }));
                          }}
                          help={`/photography/${x.slug}`}
                        />
                      </div>
                      <TextArea label="Description" rows={3} value={x.description} onChange={(v) => u({ description: v })} />
                      <ImageField label="Cover (optional)" value={x.cover} folder="photos" onChange={(v) => u({ cover: v })} help="Leave empty to use the series' first photo." />
                    </>
                  )}
                />
              </Panel>
            </>
          )}

          {tab === "music" && (
            <Panel title="On repeat" hint="Up to 4 songs show on the homepage. Paste the Apple Music share link for each.">
              <ListEditor
                items={content.music}
                onChange={(v) => set("music", v)}
                max={12}
                title={(s) => `${s.title} — ${s.artist}`}
                make={() => ({ title: "", artist: "", url: "", artwork: "" })}
                addLabel="Add song"
                render={(s, u) => (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <TextField label="Song" value={s.title} onChange={(v) => u({ title: v })} />
                      <TextField label="Artist" value={s.artist} onChange={(v) => u({ artist: v })} />
                    </div>
                    <TextField label="Apple Music link" value={s.url} placeholder="https://music.apple.com/…" onChange={(v) => u({ url: v })} />
                    <ImageField label="Album art" value={s.artwork} folder="music" onChange={(v) => u({ artwork: v })} />
                  </>
                )}
              />
            </Panel>
          )}

          {tab === "books" && (
            <Panel title="Books" hint="Shown in the 'On the nightstand' card.">
              <ListEditor
                items={content.books}
                onChange={(v) => set("books", v)}
                max={20}
                title={(b) => `${b.title} (${b.status})`}
                make={() => ({ title: "", author: "", status: "reading" as const })}
                addLabel="Add book"
                render={(b, u) => (
                  <div className="grid gap-4 sm:grid-cols-3">
                    <TextField label="Title" value={b.title} onChange={(v) => u({ title: v })} />
                    <TextField label="Author" value={b.author} onChange={(v) => u({ author: v })} />
                    <SelectField label="Status" value={b.status} options={["reading", "finished", "favourite"]} onChange={(v) => u({ status: v as typeof b.status })} />
                  </div>
                )}
              />
            </Panel>
          )}
        </section>
      </div>
    </div>
  );
}

function Panel({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-3xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-muted-2">{hint}</p>
      </div>
      {children}
    </div>
  );
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((done, fail) => {
    const img = new window.Image();
    img.onload = () => done(img);
    img.onerror = fail;
    img.src = src;
  });

function tinyCopy(img: HTMLImageElement) {
  const scale = 20 / Math.max(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.6);
}

/** Fills in a photo's pixel size and blurred preview once, when they're missing. Its line is always there, so the form doesn't move. */
function SizeProbe({ src, width, height, blur, onFound }: { src: string; width: number; height: number; blur: string; onFound: (src: string, found: { width: number; height: number; blur: string }) => void }) {
  useEffect(() => {
    if (!src || (width && height && blur)) return;
    let live = true;
    (async () => {
      const local = localCopy(src);
      const full = local !== src || !width || !height ? await loadImage(local) : null;
      const size = full ? { width: full.naturalWidth, height: full.naturalHeight } : { width, height };
      let tiny = blur;
      try {
        // The resized copy comes from this site, so the browser lets us read it.
        tiny = tinyCopy(full && (local !== src || src.startsWith("/")) ? full : await loadImage(`/_next/image?url=${encodeURIComponent(src)}&w=64&q=75`));
      } catch {}
      if (live && (size.width !== width || size.height !== height || tiny !== blur)) onFound(src, { ...size, blur: tiny });
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [src, width, height, blur, onFound]);
  return <p className="-mt-2 h-4 font-mono text-xs text-faint">{width && height ? `${width} × ${height} px` : ""}</p>;
}
