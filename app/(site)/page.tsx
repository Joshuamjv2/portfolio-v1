import Link from "next/link";
import { ContactForm } from "@/components/site/ContactForm";
import { PhotoCarousel } from "@/components/site/PhotoCarousel";
import { ProjectLine, ProjectRow } from "@/components/site/ProjectCard";
import { Headline, InlineText, SectionHeading, SmartImage } from "@/components/site/ui";
import { getContent, publishedPosts } from "@/lib/content/store";
import { photographyLink } from "@/lib/photography";
import { absoluteUrl, formatDate, jsonLd, siteUrl } from "@/lib/site";

export default async function HomePage() {
  const content = await getContent();
  const { profile, stats, experience, projects, toolbox, photos, music, books } = content;
  const posts = publishedPosts(content).slice(0, 3);
  // Featured projects get a picture; the rest are listed below in one line each. None featured: all get a picture.
  const featured = projects.some((p) => p.featured) ? projects.filter((p) => p.featured) : projects;
  const others = projects.filter((p) => !featured.includes(p));
  const sameAs = [profile.github, profile.linkedin, profile.x].filter(Boolean);

  const structured = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: profile.name,
      url: siteUrl,
      image: absoluteUrl("/icon.png"),
      jobTitle: profile.role,
      email: `mailto:${profile.email}`,
      address: { "@type": "PostalAddress", addressLocality: profile.location },
      sameAs,
      knowsAbout: toolbox.flatMap((t) => t.items),
      worksFor: experience[0] ? { "@type": "Organization", name: experience[0].company, url: experience[0].url || undefined } : undefined,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: profile.name,
      publisher: { "@id": `${siteUrl}/#person` },
    },
  ];

  return (
    <main className="mx-auto max-w-[1040px] px-5 sm:px-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structured)} />

      {/* INTRO */}
      <section className="pt-14 pb-4 md:pt-20">
        <h1 className="font-display text-[17px] leading-tight min-[400px]:text-[18px] font-semibold tracking-[-0.02em] sm:text-2xl md:text-[30px]">
          <Headline text={profile.headline} />
        </h1>
        <p className="mt-3 max-w-[600px] leading-[1.7] text-muted">{profile.intro}</p>
        <p className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px]">
          <a href={`mailto:${profile.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">Email me</a>
          {profile.available && (
            <span className="inline-flex items-center gap-2 text-sm text-muted-2">
              <span className="h-2 w-2 rounded-full bg-live" />
              {profile.availability}
            </span>
          )}
        </p>
        {stats.length > 0 && (
          <ul aria-label="Highlights" className="mt-8 flex flex-wrap gap-x-8 gap-y-2 text-sm text-muted-2">
            {stats.map((s, i) => (
              <li key={i}>
                <strong className="font-semibold text-fg">{s.value}</strong> {s.label}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* PROJECTS */}
      <section id="projects" className="pt-14 md:pt-16">
        <SectionHeading title="Projects" />
        <ul className="border-t border-line">
          {featured.map((p) => (
            <ProjectRow key={p.slug} project={p} />
          ))}
        </ul>
        {others.length > 0 && (
          <>
            <h3 className="mt-10 mb-3 font-semibold">More projects</h3>
            <ul className="border-t border-line">
              {others.map((p) => (
                <ProjectLine key={p.slug} project={p} />
              ))}
            </ul>
          </>
        )}
      </section>

      {/* WORK */}
      <section id="work" className="pt-16 md:pt-20">
        <SectionHeading title="Work" />
        {experience.map((job, i) => (
          <article key={i} className="grid gap-x-10 gap-y-3 border-t border-line py-6 md:grid-cols-[220px_1fr]">
            <div>
              <h3 className="font-semibold">
                {job.url ? (
                  <a href={job.url} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                    {job.company} ↗
                  </a>
                ) : (
                  job.company
                )}
              </h3>
              <p className="text-sm text-muted-2">{job.role}</p>
              <p className="mt-1 text-sm text-faint">{job.period}</p>
            </div>
            <ul className="flex max-w-[640px] flex-col gap-2 text-[15px] leading-relaxed text-muted">
              {job.bullets.map((b, j) => (
                <li key={j}>
                  <InlineText text={b} />
                </li>
              ))}
            </ul>
          </article>
        ))}
        {toolbox.length > 0 && (
          <dl className="grid gap-x-10 gap-y-2 border-t border-line pt-6 text-sm md:grid-cols-[220px_1fr]">
            {toolbox.map((g) => (
              <div key={g.group} className="contents">
                <dt className="font-semibold max-md:mt-2">{g.group}</dt>
                <dd className="text-muted-2">{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      {/* PHOTOGRAPHY, MUSIC, BOOKS */}
      {(photos.length > 0 || music.length > 0 || books.length > 0) && (
        <section id="life" className="pt-16 md:pt-20">
          <SectionHeading title={photos.length > 0 ? "Photography" : "Off the clock"} />
          {photos.length > 0 && <PhotoCarousel photos={photos.slice(0, 12)} moreHref={photographyLink(profile.photographyUrl)} />}
          {(music.length > 0 || books.length > 0) && (
            <div className={`grid gap-5 md:grid-cols-2 ${photos.length > 0 ? "mt-10" : ""}`}>
              {music.length > 0 && (
                <div className="rounded-[18px] border border-line-2 bg-panel p-6">
                  <p className="mb-4 font-mono text-xs text-live">On repeat · Apple Music</p>
                  <ul className="flex flex-col gap-3.5">
                    {music.slice(0, 4).map((s, i) => (
                      <li key={i}>
                        <a href={s.url || undefined} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3.5 hover:text-accent">
                          <span className="relative h-12 w-12 flex-none overflow-hidden rounded-lg bg-line">
                            {s.artwork && <SmartImage src={s.artwork} alt="" sizes="48px" className="object-cover" />}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{s.title}</span>
                            <span className="block truncate text-sm text-muted-2">{s.artist}</span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {books.length > 0 && (
                <div className="rounded-[18px] border border-line-2 bg-panel p-6">
                  <p className="mb-4 font-mono text-xs text-faint">On the nightstand</p>
                  <ul className="flex flex-col gap-3">
                    {books.slice(0, 5).map((b, i) => (
                      <li key={i} className="flex justify-between gap-3">
                        <span className={b.status === "reading" ? "font-semibold" : "text-muted-2"}>
                          {b.title}
                          {b.author && <span className="text-faint"> · {b.author}</span>}
                        </span>
                        <span className={`font-mono text-xs ${b.status === "reading" ? "text-accent" : "text-faint"}`}>{b.status}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* BLOG: only once there is something to read */}
      {posts.length > 0 && (
        <section id="blog" className="pt-16 md:pt-20">
          <SectionHeading title="Blog" aside={<Link href="/blog" className="text-sm font-semibold text-accent">All posts</Link>} />
          <ul className="border-t border-line">
            {posts.map((p) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line py-4 hover:text-accent">
                  <span className="font-medium">{p.title}</span>
                  <span className="text-sm text-faint">{formatDate(p.date)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CONTACT */}
      <section id="contact" className="pt-16 pb-20 md:pt-20">
        <SectionHeading title={profile.contactHeadline} />
        <p className="-mt-2 max-w-[600px] text-muted">{profile.contactText}</p>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <a href={`mailto:${profile.email}`} className="font-semibold text-accent underline-offset-4 hover:underline">{profile.email}</a>
          {profile.github && <a href={profile.github} target="_blank" rel="noopener noreferrer me" className="hover:text-accent">GitHub</a>}
          {profile.linkedin && <a href={profile.linkedin} target="_blank" rel="noopener noreferrer me" className="hover:text-accent">LinkedIn</a>}
          {profile.x && <a href={profile.x} target="_blank" rel="noopener noreferrer me" className="hover:text-accent">X</a>}
        </div>
        {/* The form needs Resend. Until RESEND_API_KEY is set, the button opens the visitor's email app instead. */}
        {process.env.RESEND_API_KEY ? (
          <details className="group mt-6 max-w-[600px]">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg border border-line-3 px-4 text-[15px] font-semibold hover:border-fg/50 group-open:hidden [&::-webkit-details-marker]:hidden">
              Write a message here
            </summary>
            <ContactForm />
          </details>
        ) : (
          <a
            href={`mailto:${profile.email}?subject=${encodeURIComponent(`Hello ${profile.shortName}`)}`}
            className="mt-6 inline-flex min-h-11 items-center rounded-lg border border-line-3 px-4 text-[15px] font-semibold hover:border-fg/50"
          >
            Send me an email
          </a>
        )}
      </section>
    </main>
  );
}
