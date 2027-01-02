import { z } from "zod";

const text = (max = 500) => z.string().trim().max(max);
const optionalUrl = z
  .string()
  .trim()
  .max(2000)
  .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v) || v.startsWith("mailto:"), {
    message: "Must be a full https:// link, a mailto: link or a /path",
  });

export const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and dashes only");

export const statSchema = z.object({ value: text(40), label: text(120) });

export const experienceSchema = z.object({
  company: text(120),
  url: optionalUrl,
  period: text(80),
  role: text(160),
  bullets: z.array(text(600)).max(12),
  tags: z.array(text(40)).max(20),
});

export const projectSchema = z.object({
  slug: slugSchema,
  title: text(120),
  kicker: text(120),
  summary: text(800),
  image: optionalUrl,
  imageAlt: text(200),
  stack: z.array(text(40)).max(20),
  live: optionalUrl,
  github: optionalUrl,
  featured: z.boolean(),
  // Case study
  role: text(200),
  timeline: text(80),
  problem: text(4000),
  built: z.array(z.object({ title: text(120), text: text(1000) })).max(12),
  outcomes: z.array(statSchema).max(6),
  quote: text(600),
  quoteBy: text(160),
  differently: text(3000),
});

export const photoSchema = z.object({
  src: optionalUrl,
  alt: text(200),
  caption: text(200),
  story: text(1200).default(""),
  series: z.string().trim().max(120).default(""), // series slug
  place: text(120).default(""),
  year: text(20).default(""),
  camera: text(80).default(""),
  lens: text(80).default(""),
  settings: text(80).default(""), // e.g. f/2.8 · 1/1000 s · ISO 200
  width: z.number().int().min(0).max(20000).default(0), // pixel size, so the page reserves space without cropping
  height: z.number().int().min(0).max(20000).default(0),
  blur: z.string().max(3000).regex(/^$|^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/).default(""), // tiny preview shown while loading
});

export const seriesSchema = z.object({
  slug: slugSchema,
  title: text(120),
  description: text(1200),
  cover: optionalUrl, // optional; defaults to the series' first photo
  project: z.string().trim().max(120).default(""), // photo project slug, or "" when it stands alone
  date: text(60).default(""), // e.g. 31 Dec 2026
});

/** A body of work holding several series, e.g. "Kampala Rave Scene" with one series per rave. */
export const photoProjectSchema = z.object({
  slug: slugSchema,
  title: text(120),
  description: text(2000),
  cover: optionalUrl, // optional; defaults to the first photo inside
  body: z.string().max(200_000).default(""), // the full write-up, in Markdown
});

export const photographySchema = z.object({
  intro: text(400),
  about: text(2000),
  portrait: optionalUrl,
  camera: text(80),
  lens: text(80),
  instagram: optionalUrl,
  contactLine: text(160),
});

export const songSchema = z.object({
  title: text(160),
  artist: text(160),
  url: optionalUrl,
  artwork: optionalUrl,
});

export const bookSchema = z.object({
  title: text(200),
  author: text(160),
  status: z.enum(["reading", "finished", "favourite"]),
});

export const postSchema = z.object({
  slug: slugSchema,
  title: text(200),
  excerpt: text(400),
  tag: text(40),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
  published: z.boolean(),
  cover: optionalUrl,
  coverAlt: text(200),
  photoProject: z.string().trim().max(120).default(""), // set: an article in that photo project, not a blog post
  seoTitle: text(120),
  seoDescription: text(300),
  body: z.string().max(200_000),
});

export const contentSchema = z.object({
  profile: z.object({
    name: text(120),
    shortName: text(60),
    role: text(120),
    location: text(120),
    timezone: text(40),
    available: z.boolean(),
    availability: text(160),
    headline: text(300),
    intro: text(1200),
    email: z.string().trim().email(),
    resumeUrl: optionalUrl,
    github: optionalUrl,
    linkedin: optionalUrl,
    x: optionalUrl,
    contactHeadline: text(200),
    contactText: text(400),
    // Where "See all photography" goes: /photography now, a subdomain later.
    photographyUrl: optionalUrl.default("/photography"),
  }),
  seo: z.object({
    title: text(120),
    description: text(300),
    keywords: z.array(text(60)).max(30),
  }),
  stats: z.array(statSchema).max(6),
  experience: z.array(experienceSchema).max(20),
  projects: z.array(projectSchema).max(40),
  toolbox: z.array(z.object({ group: text(60), items: z.array(text(60)).max(30) })).max(10),
  photos: z.array(photoSchema).max(500),
  photoProjects: z.array(photoProjectSchema).max(60).default([]),
  series: z.array(seriesSchema).max(300).default([]),
  photography: photographySchema.default({
    intro: "",
    about: "",
    portrait: "",
    camera: "",
    lens: "",
    instagram: "",
    contactLine: "Prints, shoots or a chat.",
  }),
  music: z.array(songSchema).max(12),
  books: z.array(bookSchema).max(20),
  posts: z.array(postSchema).max(500),
});

export type Content = z.infer<typeof contentSchema>;
export type Project = z.infer<typeof projectSchema>;
export type Post = z.infer<typeof postSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type Series = z.infer<typeof seriesSchema>;
export type PhotoProject = z.infer<typeof photoProjectSchema>;

/** Throws a readable message listing the first few problems. */
export function parseContent(input: unknown): Content {
  const result = contentSchema.safeParse(input);
  if (!result.success) {
    const issues = result.error.issues
      .slice(0, 5)
      .map((i) => `${i.path.join(" › ")}: ${i.message}`)
      .join("\n");
    throw new Error(issues);
  }
  const content = result.data;
  for (const [name, list] of [
    ["project", content.projects],
    ["post", content.posts],
    ["photography page", [...content.photoProjects, ...content.series]], // they share /photography/…
  ] as const) {
    const seen = new Set<string>();
    for (const item of list) {
      if (seen.has(item.slug)) throw new Error(`Two ${name}s share the slug "${item.slug}"`);
      seen.add(item.slug);
      if (name === "photography page" && item.slug === "all") throw new Error('The slug "all" is taken by the All photos page. Pick another one.');
    }
  }
  return content;
}
