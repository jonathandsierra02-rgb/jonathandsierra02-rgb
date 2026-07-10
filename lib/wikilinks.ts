import { visit } from "unist-util-visit";
import { slugify } from "./slug";

interface TextNode {
  type: "text";
  value: string;
}

interface LinkNode {
  type: "link";
  url: string;
  data: { hProperties: { className: string } };
  children: TextNode[];
}

const WIKILINK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;

/**
 * remark plugin turning [[Page Title]] and [[page-slug|Label]] into
 * internal links, so pages can reference each other.
 */
export function remarkWikiLinks(options?: { prefix?: string }) {
  const prefix = options?.prefix ?? "/";
  return (tree: unknown) => {
    visit(
      tree as never,
      "text",
      (node: TextNode, index: number | undefined, parent: { type: string; children: unknown[] } | undefined) => {
        if (!parent || index === undefined) return;
        if (parent.type === "link" || parent.type === "linkReference") return;

        const value = node.value;
        WIKILINK.lastIndex = 0;
        if (!WIKILINK.test(value)) return;
        WIKILINK.lastIndex = 0;

        const nodes: (TextNode | LinkNode)[] = [];
        let last = 0;
        let match: RegExpExecArray | null;
        while ((match = WIKILINK.exec(value))) {
          if (match.index > last) {
            nodes.push({ type: "text", value: value.slice(last, match.index) });
          }
          const target = match[1].trim();
          const label = (match[2] ?? match[1]).trim();
          nodes.push({
            type: "link",
            url: `${prefix}${slugify(target)}`,
            data: { hProperties: { className: "wikilink" } },
            children: [{ type: "text", value: label }],
          });
          last = match.index + match[0].length;
        }
        if (last < value.length) {
          nodes.push({ type: "text", value: value.slice(last) });
        }

        parent.children.splice(index, 1, ...nodes);
        return index + nodes.length;
      }
    );
  };
}
