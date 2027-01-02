# Muwanguzi Joshua — Portfolio

Next.js 16 (App Router) on **Vercel**, with **Cloudflare R2** for content and photos, **Cloudflare Turnstile** for spam protection and **Resend** for contact emails. Everything is free-tier and deploys as one Vercel project: there is no separate backend.

- `/` — homepage (hero with live demo, experience, projects, toolbox, photos, music, books, blog, contact)
- `/projects/[slug]` — case studies
- `/blog`, `/blog/[slug]`, `/blog/rss.xml` — blog
- `/photography`, `/photography/[series]`, `/photography/[series]/[n]` — a separate photography portfolio with its own light look, projects that hold several series (e.g. Kampala Rave Scene, one series per rave), and a full-photo viewer (← → keys flip, Esc closes). `/photos` redirects here. It can move to a subdomain later (see below).
- `/admin` — dashboard to edit **everything**, write blog posts and upload images
- `/admin/workout` — your private guided workout (signed-in only, never indexed); `/admin/workout/plan` for the 12-week overview, `/admin/workout/edit` to change equipment, exercises and phases or regenerate the plan with AI

## Light and dark mode

The site follows the visitor's system setting on first visit, and the sun/moon button in the nav switches and remembers their choice. Colours live as CSS variables in `app/globals.css` (`:root` for dark, `[data-theme="light"]` for light).

Images are never cropped: photos, project images and blog covers sit whole on a white panel.

## How it works

All site content (profile, projects, posts, drafts…) lives in one JSON file, `content/site.json`, in your **private** R2 data bucket. Your workout plan and log live there too (`workout/plan.json`, `workout/progress.json`). Images live in a separate **public** bucket. Pages are cached and served statically. When you press **Save & publish** in `/admin`:

1. the content is validated and written to R2 (plus a timestamped backup in `content/history/`),
2. the cache is cleared so every page re-renders with the new content,
3. new and updated pages are pre-visited in the background, so Google and the first visitor get a fully rendered page.

Images upload **directly from your browser to R2** using a 5-minute signed link, so there are no Vercel size limits and your R2 keys never leave the server.

Until R2 is configured, the site shows the built-in defaults from `lib/content/default.ts` and the admin is read-only.

## Run locally

```bash
npm install
cp .env.example .env.local   # fill in at least ADMIN_PASSWORD and SESSION_SECRET
npm run dev
```

Open http://localhost:3000 and http://localhost:3000/admin.

## Set up (one time, all free)

### 1. Cloudflare R2

You need two buckets: one public for images, one private for content. Keeping them apart means drafts and your workout plan can never be read through the public image domain.

1. Cloudflare dashboard → **R2** → **Create bucket** → name it `portfolio` (images). Create a second bucket named `portfolio-data` (content). **Don't** connect a domain or turn on public access for `portfolio-data`.
2. `portfolio` bucket → **Settings** → **Custom Domains** → connect e.g. `media.yourdomain.com` (the domain must be on Cloudflare). This makes images public and fast. Don't use the `r2.dev` URL in production; it's rate-limited.
3. `portfolio` bucket → **Settings** → **CORS policy** → paste (swap in your domain):

   ```json
   [
     {
       "AllowedOrigins": ["https://yourdomain.com", "http://localhost:3000"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. R2 → **Manage API tokens** → **Create API token** → permission **Object Read & Write**, limited to the `portfolio` and `portfolio-data` buckets only. Copy the Access Key ID, Secret Access Key and your Account ID.

### 2. Cloudflare Turnstile

Cloudflare dashboard → **Turnstile** → **Add widget** → add your domain and `localhost`. Copy the site key and secret key.

### 3. Resend

Sign up at resend.com → **API Keys** → create one. Without a verified domain you can only send to your own account email, which is all the contact form needs. Later you can verify your domain and set `CONTACT_FROM_EMAIL=Portfolio <hello@yourdomain.com>`.

### 4. Vercel

1. Push this project to GitHub and import it in Vercel (or replace the contents of your existing portfolio repo with it).
2. Add every variable from `.env.example` under **Settings → Environment Variables**.
3. Deploy. Then open `/admin`, sign in, and press **Save & publish** once to copy the defaults into R2.

### 5. Search engines

1. Google Search Console → add your domain → verify (or put the HTML-tag code in `GOOGLE_SITE_VERIFICATION` and redeploy).
2. Submit `https://yourdomain.com/sitemap.xml`.
3. Do the same in Bing Webmaster Tools (it can import from Google).

## SEO included

- Per-page titles, descriptions and canonical URLs; editable site-wide SEO and per-post SEO fields in the admin (with a Google preview).
- Auto-generated social cards (Open Graph / X) for the homepage, every post and every case study.
- JSON-LD structured data: `Person`, `WebSite`, `Blog`, `BlogPosting`, `CreativeWork`, `BreadcrumbList`.
- `sitemap.xml`, `robots.txt` (admin blocked), RSS feed, web manifest, icons.
- Static, cached pages; optimised images (AVIF/WebP); self-hosted fonts; semantic HTML and good accessibility.

## Security

- Admin password compared in constant time; failed logins are slowed down and protected by Turnstile.
- Session is a signed, `httpOnly`, `secure`, `sameSite=strict` cookie (7 days).
- Every admin action checks the session on the server. Content is validated with Zod before saving.
- Blog markdown ignores raw HTML; links only allow `https://`, `mailto:` or site paths.
- Security headers (HSTS, no framing, nosniff, referrer and permissions policy); `/admin` is `noindex`.

## Editing defaults in code

`lib/content/default.ts` holds the starting content. After your first save, R2 is the source of truth and the admin is where you edit.

## Photography subdomain (later)

The photography site works at `/photography` now. To move it to e.g. `photos.yourdomain.com`:

1. Vercel → Project → **Settings → Domains** → add `photos.yourdomain.com` to this same project, and add the DNS record Vercel shows in Cloudflare (DNS only, grey cloud).
2. Add `PHOTOS_HOST=photos.yourdomain.com` to the Vercel environment variables and redeploy.
3. Admin → Profile → set "See all photography" to `https://photos.yourdomain.com`.

After that, the subdomain serves the photography pages, `yourdomain.com/photography/...` redirects there permanently, and canonical URLs and the sitemap use the subdomain.

## Workout area

Only you can open it (it needs the admin sign-in), and it's never indexed. Open `/admin/workout` on your phone: it picks today's session from the 12-week plan, walks you through each exercise with a drawing of the start and finish position, times your rests, and keeps the screen awake. Use the week button to do any week's routine just for today, move the whole plan to another week, or restart the current week. Edit equipment, exercises and phases at `/admin/workout/edit`; the "Regenerate with AI" tab gives you a prompt to paste into any AI chat and imports the answer after checking it.

## Photo projects, series and articles

- **Project** (e.g. Kampala Rave Scene) → `/photography/kampala-rave-scene`: cover, write-up with a contents list, pictures series by series, then a Journal.
- **Series** (one event) → `/photography/warehouse-night`. Put it in a project, or leave it on its own.
- **Article** → `/photography/<project>/journal/<article>`. Write it under **Admin → Blog & articles** and set "Where it appears" to the project. It stays out of the blog and its RSS feed.

Pictures in any write-up: `![what it shows](link "Caption")`. Neighbouring lines sit side by side; an empty line between them keeps them apart. The editor's **Upload pictures** and **From my photos** buttons write this for you.
