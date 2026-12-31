import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { getContent } from "@/lib/content/store";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const inter = localFont({ src: "./fonts/inter-latin-wght-normal.woff2", variable: "--font-inter", display: "swap" });
const grotesk = localFont({ src: "./fonts/space-grotesk-latin-wght-normal.woff2", variable: "--font-grotesk", display: "swap" });
const jetbrains = localFont({ src: "./fonts/jetbrains-mono-latin-wght-normal.woff2", variable: "--font-jetbrains", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const { seo, profile } = await getContent();
  return {
    metadataBase: new URL(siteUrl),
    title: { default: seo.title, template: `%s — ${profile.name}` },
    description: seo.description,
    keywords: seo.keywords,
    authors: [{ name: profile.name, url: siteUrl }],
    creator: profile.name,
    applicationName: profile.name,
    alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/blog/rss.xml", title: `${profile.name} — Blog` }] } },
    openGraph: { type: "website", siteName: profile.name, title: seo.title, description: seo.description, url: "/", locale: "en_GB" },
    twitter: { card: "summary_large_image", title: seo.title, description: seo.description },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    verification: { google: process.env.GOOGLE_SITE_VERIFICATION || "lAPdA4odXay0syYnJjQCKmTk9RfchWP1pDvWqaf392o" },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0c0d0b" },
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
  ],
  colorScheme: "dark light",
};

// Runs before the page paints so there's no flash of the wrong theme.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme="dark"}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${grotesk.variable} ${jetbrains.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
