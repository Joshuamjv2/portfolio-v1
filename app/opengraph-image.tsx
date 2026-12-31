import { getContent } from "@/lib/content/store";
import { ogCard, ogSize } from "@/lib/og";
import { plainHeadline } from "@/lib/site";

export const size = ogSize;
export const contentType = "image/png";
export const alt = "Muwanguzi Joshua — full-stack software engineer";

export default async function Image() {
  const { profile } = await getContent();
  return ogCard({ kicker: profile.role, title: plainHeadline(profile.headline), footer: profile.name });
}
