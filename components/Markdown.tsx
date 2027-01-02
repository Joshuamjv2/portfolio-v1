import GithubSlugger from "github-slugger";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { imageComponents, type KnownPhoto } from "./MarkdownImages";

/** The ## headings of a text, with the same ids rehype-slug gives them, for a contents list. */
export function headings(markdown: string) {
  const slugger = new GithubSlugger();
  const plain = (s: string) => s.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`~]/g, "").trim();
  return markdown
    .replace(/^(```|~~~)[\s\S]*?^\1/gm, "")
    .split("\n")
    .map((line) => line.match(/^(#{1,6})\s+(.+?)\s*#*$/))
    .filter((m) => m !== null)
    .map((m) => ({ level: m[1].length, text: plain(m[2]), id: slugger.slug(plain(m[2])) }))
    .filter((h) => h.level === 2);
}

/** Renders Markdown writing. Raw HTML is ignored (react-markdown's safe default). */
export function Markdown({ children, photos, className = "" }: { children: string; photos?: Map<string, KnownPhoto>; className?: string }) {
  return (
    <div className={`prose-post ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, [rehypeHighlight, { detect: true, ignoreMissing: true }]]}
        components={{
          a: ({ href = "", children, ...rest }) => {
            const external = /^https?:\/\//.test(href);
            return (
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...rest}>
                {children}
              </a>
            );
          },
          ...imageComponents(photos),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
