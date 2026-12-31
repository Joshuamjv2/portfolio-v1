import type { MetadataRoute } from "next";
import { getContent } from "@/lib/content/store";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const { profile, seo } = await getContent();
  return {
    name: profile.name,
    short_name: profile.shortName,
    description: seo.description,
    start_url: "/",
    display: "browser",
    background_color: "#0c0d0b",
    theme_color: "#0c0d0b",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png" }],
  };
}
