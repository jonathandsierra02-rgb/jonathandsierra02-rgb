import Link from "next/link";
import type { ReactNode } from "react";
import { compileMDX } from "next-mdx-remote/rsc";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { remarkWikiLinks } from "./wikilinks";

function isInternal(href: string): boolean {
  return href.startsWith("/") || href.startsWith("#");
}

/** Generic responsive iframe embed: <Embed src="..." /> in page content. */
function Embed({ src, title }: { src: string; title?: string }) {
  return (
    <span className="block relative w-full overflow-hidden rounded-lg border border-ink-200 dark:border-ink-700 my-4" style={{ paddingBottom: "56.25%" }}>
      <iframe
        src={src}
        title={title ?? "Embedded content"}
        className="absolute inset-0 h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </span>
  );
}

/** YouTube embed: <YouTube id="dQw4w9WgXcQ" /> */
function YouTube({ id }: { id: string }) {
  return <Embed src={`https://www.youtube-nocookie.com/embed/${id}`} title="YouTube video" />;
}

function Callout({ children, emoji = "💡" }: { children: ReactNode; emoji?: string }) {
  return (
    <div className="my-4 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
      <span aria-hidden>{emoji}</span>
      <div className="min-w-0 [&>p]:m-0">{children}</div>
    </div>
  );
}

/** Renders nothing for JSX tags we don't recognize instead of crashing. */
function UnknownComponent({ children }: { children?: ReactNode }) {
  return <>{children}</>;
}

const baseComponents: Record<string, unknown> = {
  a: ({ href = "", children, ...rest }: { href?: string; children?: ReactNode }) =>
    isInternal(href) ? (
      <Link href={href} {...rest}>
        {children}
      </Link>
    ) : (
      <a href={href} target="_blank" rel="noreferrer noopener" {...rest}>
        {children}
      </a>
    ),
  img: ({ src = "", alt = "" }: { src?: string; alt?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className="max-w-full rounded-lg border border-ink-200 dark:border-ink-800" loading="lazy" />
  ),
  Embed,
  YouTube,
  Callout,
};

/**
 * Component lookup that answers any capitalized tag name, so a typo like
 * <Youtube /> degrades to its children instead of a render crash.
 */
const components = new Proxy(baseComponents, {
  get(target, prop) {
    if (typeof prop === "string" && prop in target) return target[prop];
    if (typeof prop === "string" && /^[A-Z]/.test(prop)) return UnknownComponent;
    return undefined;
  },
  has(target, prop) {
    return typeof prop === "string" && (prop in target || /^[A-Z]/.test(prop));
  },
}) as NonNullable<Parameters<typeof compileMDX>[0]["components"]>;

/**
 * Escapes `{`/`}` outside of code fences and inline code spans. MDX treats
 * braces as JavaScript expressions, which would *execute* (or crash) at
 * render time; wiki content should never do that.
 */
export function escapeMdxBraces(source: string): string {
  const lines = source.split("\n");
  let inFence = false;
  const out = lines.map((line) => {
    const fence = line.match(/^\s*(```|~~~)/);
    if (fence) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    // Leave inline code spans (`...`) untouched; escape braces elsewhere.
    return line
      .split(/(`+[^`]*`+)/)
      .map((seg, i) => (i % 2 === 1 ? seg : seg.replace(/([{}])/g, "\\$1")))
      .join("");
  });
  return out.join("\n");
}

const baseOptions = {
  remarkPlugins: [remarkGfm, remarkWikiLinks],
  rehypePlugins: [rehypeHighlight],
};

/**
 * Renders page markdown to React. Tries MDX first (so embeds like
 * <YouTube id="..." /> work), then plain markdown (tolerant of stray "<"),
 * and finally falls back to preformatted text so a page never hard-crashes
 * on odd content.
 */
export async function renderMarkdown(source: string): Promise<ReactNode> {
  for (const format of ["mdx", "md"] as const) {
    try {
      const { content } = await compileMDX({
        source: format === "mdx" ? escapeMdxBraces(source) : source,
        components,
        options: {
          mdxOptions: { ...baseOptions, format },
          parseFrontmatter: false,
        },
      });
      return content;
    } catch {
      // fall through to the next, more tolerant format
    }
  }
  return <pre className="whitespace-pre-wrap">{source}</pre>;
}
