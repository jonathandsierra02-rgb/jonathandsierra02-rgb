import type { Block, BlockType } from "./types";

let counter = 0;
export function newBlockId(): string {
  counter += 1;
  return `b${Date.now().toString(36)}${counter}`;
}

export function makeBlock(type: BlockType = "p", content = ""): Block {
  return { id: newBlockId(), type, content };
}

const CALLOUT_EMOJI = "💡";

/** Serializes editor blocks into the markdown stored in Supabase. */
export function blocksToMarkdown(blocks: Block[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    const text = block.content;
    switch (block.type) {
      case "h1":
        parts.push(`# ${text}`);
        break;
      case "h2":
        parts.push(`## ${text}`);
        break;
      case "h3":
        parts.push(`### ${text}`);
        break;
      case "bullet":
        parts.push(
          text
            .split("\n")
            .filter((l) => l.trim() !== "")
            .map((l) => `- ${l}`)
            .join("\n")
        );
        break;
      case "numbered":
        parts.push(
          text
            .split("\n")
            .filter((l) => l.trim() !== "")
            .map((l, i) => `${i + 1}. ${l}`)
            .join("\n")
        );
        break;
      case "code":
        parts.push(`\`\`\`${block.lang ?? ""}\n${text}\n\`\`\``);
        break;
      case "image":
        if (text.trim()) parts.push(`![${block.alt ?? ""}](${text.trim()})`);
        break;
      case "divider":
        parts.push("---");
        break;
      case "callout":
        parts.push(`<Callout>${text}</Callout>`);
        break;
      case "quote":
        parts.push(
          text
            .split("\n")
            .map((l) => `> ${l}`)
            .join("\n")
        );
        break;
      default:
        parts.push(text);
    }
  }
  return parts.filter((p) => p !== "").join("\n\n") + "\n";
}

const IMAGE_LINE = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/;

/**
 * Best-effort inverse of blocksToMarkdown, used to load existing pages into
 * the block editor. Unrecognized constructs become paragraph blocks, so
 * nothing is lost on a round trip.
 */
export function markdownToBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    const fence = line.match(/^```(\S*)\s*$/);
    if (fence) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        code.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence
      blocks.push({ ...makeBlock("code", code.join("\n")), lang: fence[1] || "" });
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const type = (["h1", "h2", "h3"] as const)[heading[1].length - 1];
      blocks.push(makeBlock(type, heading[2]));
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) {
      blocks.push(makeBlock("divider"));
      i += 1;
      continue;
    }

    const image = line.match(IMAGE_LINE);
    if (image) {
      blocks.push({ ...makeBlock("image", image[2]), alt: image[1] });
      i += 1;
      continue;
    }

    if (/^<Callout>/.test(line)) {
      const collected: string[] = [];
      let text = line.replace(/^<Callout>/, "");
      while (i < lines.length && !text.includes("</Callout>")) {
        collected.push(text);
        i += 1;
        text = lines[i] ?? "";
      }
      collected.push(text.replace(/<\/Callout>.*$/, ""));
      i += 1;
      blocks.push(
        makeBlock("callout", collected.join("\n").replace(/^\n+|\n+$/g, ""))
      );
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[-*]\s+/, ""));
        i += 1;
      }
      blocks.push(makeBlock("bullet", items.join("\n")));
      continue;
    }

    if (/^\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push(makeBlock("numbered", items.join("\n")));
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quoted.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      const joined = quoted.join("\n");
      if (joined.startsWith(`${CALLOUT_EMOJI} `)) {
        blocks.push(makeBlock("callout", joined.slice(CALLOUT_EMOJI.length + 1)));
      } else {
        blocks.push(makeBlock("quote", joined));
      }
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3}\s|```|[-*]\s|\d+[.)]\s|>\s?|<Callout>|(-{3,}|\*{3,}|_{3,})\s*$)/.test(lines[i]) &&
      !IMAGE_LINE.test(lines[i])
    ) {
      para.push(lines[i]);
      i += 1;
    }
    blocks.push(makeBlock("p", para.join("\n")));
  }

  return blocks.length > 0 ? blocks : [makeBlock()];
}
