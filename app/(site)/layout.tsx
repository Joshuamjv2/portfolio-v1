import { CommandPalette, type PaletteItem } from "@/components/site/CommandPalette";
import { Footer } from "@/components/site/Footer";
import { Nav } from "@/components/site/Nav";
import { getContent, publishedPosts } from "@/lib/content/store";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const content = await getContent();
  const items: PaletteItem[] = [
    { label: "Home", hint: "page", href: "/" },
    { label: "Work experience", hint: "section", href: "/#work" },
    { label: "Projects", hint: "section", href: "/#projects" },
    { label: "Blog", hint: "page", href: "/blog" },
    { label: "Photography", hint: "page", href: "/photography" },
    { label: "Contact", hint: "section", href: "/#contact" },
    ...content.projects.map((p) => ({ label: p.title, hint: "project", href: `/projects/${p.slug}` })),
    ...publishedPosts(content).map((p) => ({ label: p.title, hint: "post", href: `/blog/${p.slug}` })),
    ...(content.profile.resumeUrl ? [{ label: "Résumé", hint: "pdf", href: content.profile.resumeUrl, external: true }] : []),
    { label: "Email me", hint: "contact", href: `mailto:${content.profile.email}`, external: true },
  ];
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-fg focus:px-4 focus:py-2 focus:text-ink">
        Skip to content
      </a>
      <Nav content={content} />
      <div id="main">{children}</div>
      <Footer content={content} />
      <CommandPalette items={items} />
    </>
  );
}
