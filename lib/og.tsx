import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const ogSize = { width: 1200, height: 630 };

const assets = Promise.all([
  readFile(join(process.cwd(), "assets/og/space-grotesk-latin-600-normal.woff")),
  readFile(join(process.cwd(), "assets/og/inter-latin-400-normal.woff")),
  readFile(join(process.cwd(), "public/images/logo.png"), "base64"),
]);

/** Shared branded social card used by every page's opengraph-image. */
export async function ogCard({ kicker, title, footer }: { kicker: string; title: string; footer: string }) {
  const [grotesk, inter, logo] = await assets;
  const size = title.length > 70 ? 58 : title.length > 40 ? 68 : 80;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0c0d0b", padding: "72px 80px", color: "#eeece6", fontFamily: "Inter" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`data:image/png;base64,${logo}`} height={84} width={50} alt="" />
          <div style={{ display: "flex", fontSize: 26, color: "#ff7a3d", fontFamily: "Inter" }}>{kicker}</div>
        </div>
        <div style={{ display: "flex", fontFamily: "Grotesk", fontSize: size, lineHeight: 1.05, letterSpacing: "-0.03em" }}>{title}</div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#a3a69c", borderTop: "1px solid #2c3029", paddingTop: 28 }}>
          <span>{footer}</span>
          <span style={{ display: "flex", alignItems: "center", color: "#6ee7a0" }}><span style={{ width: 12, height: 12, borderRadius: 6, background: "#6ee7a0", marginRight: 12 }} />full-stack · Kampala</span>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Grotesk", data: grotesk, weight: 600, style: "normal" },
        { name: "Inter", data: inter, weight: 400, style: "normal" },
      ],
    },
  );
}
