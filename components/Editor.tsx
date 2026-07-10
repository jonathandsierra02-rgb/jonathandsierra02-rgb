"use client";

import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ActionState } from "@/app/actions";
import { blocksToMarkdown, makeBlock } from "@/lib/blocks";
import { slugify } from "@/lib/slug";
import type { Block, BlockType } from "@/lib/types";

/* ---------------------------------------------------------------- menu -- */

interface MenuOption {
  type: BlockType;
  label: string;
  hint: string;
  icon: string;
  keywords: string;
}

const MENU_OPTIONS: MenuOption[] = [
  { type: "p", label: "Text", hint: "Plain paragraph", icon: "¶", keywords: "text paragraph plain" },
  { type: "h1", label: "Heading 1", hint: "Large section heading", icon: "H1", keywords: "heading title h1" },
  { type: "h2", label: "Heading 2", hint: "Medium section heading", icon: "H2", keywords: "heading h2 sub" },
  { type: "h3", label: "Heading 3", hint: "Small section heading", icon: "H3", keywords: "heading h3" },
  { type: "bullet", label: "Bulleted list", hint: "One item per line", icon: "•", keywords: "list bullet unordered ul" },
  { type: "numbered", label: "Numbered list", hint: "One item per line", icon: "1.", keywords: "list numbered ordered ol" },
  { type: "code", label: "Code", hint: "Code block with syntax highlight", icon: "</>", keywords: "code snippet fence" },
  { type: "image", label: "Image", hint: "Embed an image by URL", icon: "🖼", keywords: "image picture photo embed" },
  { type: "divider", label: "Divider", hint: "Horizontal rule", icon: "—", keywords: "divider rule separator hr" },
  { type: "callout", label: "Callout", hint: "Highlighted note", icon: "💡", keywords: "callout note info warning tip" },
  { type: "quote", label: "Quote", hint: "Block quote", icon: "❝", keywords: "quote blockquote cite" },
];

/* ------------------------------------------------------------- helpers -- */

const BLOCK_PLACEHOLDER: Record<BlockType, string> = {
  p: "Type “/” for commands…",
  h1: "Heading 1",
  h2: "Heading 2",
  h3: "Heading 3",
  bullet: "List item (one per line)",
  numbered: "List item (one per line)",
  code: "Your code…",
  image: "https://example.com/image.png",
  divider: "",
  callout: "Something worth highlighting…",
  quote: "Quote…",
};

const TEXT_STYLE: Partial<Record<BlockType, string>> = {
  h1: "text-3xl font-bold tracking-tight",
  h2: "text-2xl font-semibold tracking-tight",
  h3: "text-xl font-semibold",
  code: "font-mono text-[13px] leading-6",
};

/** Markdown-style shortcuts typed at the start of an empty paragraph. */
const TYPING_SHORTCUTS: [string, BlockType][] = [
  ["# ", "h1"],
  ["## ", "h2"],
  ["### ", "h3"],
  ["- ", "bullet"],
  ["* ", "bullet"],
  ["1. ", "numbered"],
  ["> ", "quote"],
  ["```", "code"],
];

function autoResize(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "0px";
  el.style.height = `${el.scrollHeight}px`;
}

/* -------------------------------------------------------------- editor -- */

export interface EditorInitial {
  id?: string;
  title?: string;
  slug?: string;
  parent_id?: string | null;
  is_public?: boolean;
  blocks?: Block[];
}

export default function Editor({
  action,
  initial,
  parents,
  submitLabel,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initial?: EditorInitial;
  parents: { id: string; title: string }[];
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    action,
    {}
  );

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initial?.slug));
  const [blocks, setBlocks] = useState<Block[]>(
    initial?.blocks?.length ? initial.blocks : [makeBlock()]
  );

  // Slash menu state
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [menuIndex, setMenuIndex] = useState(0);
  const refs = useRef(new Map<string, HTMLTextAreaElement>());
  const focusAfterRender = useRef<string | null>(null);

  useEffect(() => {
    if (focusAfterRender.current) {
      const el = refs.current.get(focusAfterRender.current);
      el?.focus();
      autoResize(el ?? null);
      focusAfterRender.current = null;
    }
  });

  const menuBlock = blocks.find((b) => b.id === menuFor);
  const menuQuery =
    menuBlock && menuBlock.content.startsWith("/")
      ? menuBlock.content.slice(1).toLowerCase()
      : "";
  const menuOptions = useMemo(
    () =>
      MENU_OPTIONS.filter(
        (o) =>
          !menuQuery ||
          o.label.toLowerCase().includes(menuQuery) ||
          o.keywords.includes(menuQuery)
      ),
    [menuQuery]
  );

  const patchBlock = useCallback((id: string, patch: Partial<Block>) => {
    setBlocks((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }, []);

  const insertAfter = useCallback((id: string, block: Block) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      const next = [...prev];
      next.splice(idx + 1, 0, block);
      return next;
    });
    focusAfterRender.current = block.id;
  }, []);

  const removeBlock = useCallback(
    (id: string) => {
      setBlocks((prev) => {
        if (prev.length === 1) return [makeBlock()];
        const idx = prev.findIndex((b) => b.id === id);
        const next = prev.filter((b) => b.id !== id);
        const neighbor = next[Math.max(0, idx - 1)];
        if (neighbor) focusAfterRender.current = neighbor.id;
        return next;
      });
      if (menuFor === id) setMenuFor(null);
    },
    [menuFor]
  );

  const moveBlock = useCallback((id: string, dir: -1 | 1) => {
    setBlocks((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  }, []);

  const applyMenuChoice = useCallback(
    (blockId: string, type: BlockType) => {
      patchBlock(blockId, { type, content: "" });
      setMenuFor(null);
      setMenuIndex(0);
      if (type === "divider") {
        const p = makeBlock();
        insertAfter(blockId, p);
      } else {
        focusAfterRender.current = blockId;
      }
    },
    [patchBlock, insertAfter]
  );

  const onBlockChange = useCallback(
    (block: Block, value: string) => {
      // Open/close the slash menu
      if (value.startsWith("/") && block.type === "p") {
        setMenuFor(block.id);
        setMenuIndex(0);
      } else if (menuFor === block.id) {
        setMenuFor(null);
      }

      // Markdown typing shortcuts on paragraphs
      if (block.type === "p") {
        for (const [prefix, type] of TYPING_SHORTCUTS) {
          if (value === prefix) {
            patchBlock(block.id, { type, content: "" });
            focusAfterRender.current = block.id;
            return;
          }
        }
      }

      patchBlock(block.id, { content: value });
    },
    [menuFor, patchBlock]
  );

  const onBlockKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>, block: Block) => {
      const menuOpen = menuFor === block.id && menuOptions.length > 0;

      if (menuOpen) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setMenuIndex((i) => (i + 1) % menuOptions.length);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setMenuIndex((i) => (i - 1 + menuOptions.length) % menuOptions.length);
          return;
        }
        if (e.key === "Enter" || e.key === "Tab") {
          e.preventDefault();
          applyMenuChoice(block.id, menuOptions[menuIndex].type);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setMenuFor(null);
          return;
        }
      }

      const multiline =
        block.type === "code" ||
        block.type === "bullet" ||
        block.type === "numbered";

      if (e.key === "Enter" && !e.shiftKey) {
        if (!multiline) {
          e.preventDefault();
          insertAfter(block.id, makeBlock());
          return;
        }
        // In lists, Enter on an empty trailing line exits the block.
        if (
          block.type !== "code" &&
          (block.content === "" || block.content.endsWith("\n"))
        ) {
          e.preventDefault();
          patchBlock(block.id, { content: block.content.replace(/\n$/, "") });
          insertAfter(block.id, makeBlock());
          return;
        }
      }

      if (e.key === "Backspace" && block.content === "") {
        e.preventDefault();
        removeBlock(block.id);
      }
    },
    [
      menuFor,
      menuOptions,
      menuIndex,
      applyMenuChoice,
      insertAfter,
      patchBlock,
      removeBlock,
    ]
  );

  const markdown = useMemo(() => blocksToMarkdown(blocks), [blocks]);
  const effectiveSlug = slugTouched ? slug : slugify(title);

  return (
    <form action={formAction} className="mx-auto max-w-prose px-6 py-10">
      {initial?.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="content" value={markdown} />

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        name="title"
        placeholder="Untitled"
        required
        className="w-full bg-transparent text-4xl font-bold tracking-tight outline-none placeholder:text-ink-300 dark:placeholder:text-ink-600"
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <label className="flex items-center gap-2 text-ink-500">
          <span>/</span>
          <input
            name="slug"
            value={effectiveSlug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(slugify(e.target.value) || e.target.value);
            }}
            placeholder="page-slug"
            className="w-44 rounded border border-ink-200 bg-transparent px-2 py-1 font-mono text-xs outline-none focus:border-accent-500 dark:border-ink-700"
          />
        </label>

        <label className="flex items-center gap-2 text-ink-500">
          Folder
          <select
            name="parent_id"
            defaultValue={initial?.parent_id ?? ""}
            className="rounded border border-ink-200 bg-transparent px-2 py-1 text-xs outline-none focus:border-accent-500 dark:border-ink-700 dark:bg-ink-950"
          >
            <option value="">(top level)</option>
            {parents
              .filter((p) => p.id !== initial?.id)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
          </select>
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-ink-500">
          <input
            type="checkbox"
            name="is_public"
            defaultChecked={initial?.is_public ?? false}
            className="h-4 w-4 accent-accent-600"
          />
          Public page
        </label>
      </div>

      <div className="mt-8 space-y-1">
        {blocks.map((block) => (
          <BlockRow
            key={block.id}
            block={block}
            registerRef={(el) => {
              if (el) refs.current.set(block.id, el);
              else refs.current.delete(block.id);
            }}
            onChange={(v) => onBlockChange(block, v)}
            onKeyDown={(e) => onBlockKeyDown(e, block)}
            onPatch={(patch) => patchBlock(block.id, patch)}
            onRemove={() => removeBlock(block.id)}
            onMove={(dir) => moveBlock(block.id, dir)}
            menuOpen={menuFor === block.id}
            menuOptions={menuOptions}
            menuIndex={menuIndex}
            onMenuHover={setMenuIndex}
            onMenuPick={(type) => applyMenuChoice(block.id, type)}
          />
        ))}
      </div>

      <button
        type="button"
        onClick={() => {
          const b = makeBlock();
          setBlocks((prev) => [...prev, b]);
          focusAfterRender.current = b.id;
        }}
        className="mt-3 text-sm text-ink-400 hover:text-ink-600 dark:hover:text-ink-200"
      >
        + Add block
      </button>

      {state.error && (
        <p className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="mt-8 flex items-center gap-3 border-t border-ink-100 pt-6 dark:border-ink-800">
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-ink-900 px-5 py-2 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-50 dark:bg-ink-100 dark:text-ink-900 dark:hover:bg-white"
        >
          {pending ? "Saving…" : submitLabel}
        </button>
        <span className="text-xs text-ink-400">
          Tip: type <kbd className="rounded border border-ink-200 px-1 dark:border-ink-700">/</kbd>{" "}
          in an empty block for commands. Link other pages with{" "}
          <code>[[Page Title]]</code>.
        </span>
      </div>
    </form>
  );
}

/* ----------------------------------------------------------- block row -- */

function BlockRow({
  block,
  registerRef,
  onChange,
  onKeyDown,
  onPatch,
  onRemove,
  onMove,
  menuOpen,
  menuOptions,
  menuIndex,
  onMenuHover,
  onMenuPick,
}: {
  block: Block;
  registerRef: (el: HTMLTextAreaElement | null) => void;
  onChange: (value: string) => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onPatch: (patch: Partial<Block>) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
  menuOpen: boolean;
  menuOptions: MenuOption[];
  menuIndex: number;
  onMenuHover: (i: number) => void;
  onMenuPick: (type: BlockType) => void;
}) {
  const controls = (
    <div className="absolute -left-16 top-1 hidden gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 sm:flex">
      <button type="button" tabIndex={-1} onClick={() => onMove(-1)} title="Move up" className="rounded p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-800">↑</button>
      <button type="button" tabIndex={-1} onClick={() => onMove(1)} title="Move down" className="rounded p-1 text-ink-300 hover:bg-ink-100 hover:text-ink-600 dark:hover:bg-ink-800">↓</button>
      <button type="button" tabIndex={-1} onClick={onRemove} title="Delete block" className="rounded p-1 text-ink-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10">✕</button>
    </div>
  );

  if (block.type === "divider") {
    return (
      <div className="group relative py-3">
        {controls}
        <hr className="border-ink-200 dark:border-ink-700" />
      </div>
    );
  }

  if (block.type === "image") {
    return (
      <div className="group relative rounded-lg border border-dashed border-ink-200 p-3 dark:border-ink-700">
        {controls}
        <p className="mb-2 text-xs font-medium uppercase tracking-wider text-ink-400">Image</p>
        <input
          value={block.content}
          onChange={(e) => onPatch({ content: e.target.value })}
          placeholder={BLOCK_PLACEHOLDER.image}
          className="w-full rounded border border-ink-200 bg-transparent px-2 py-1.5 font-mono text-xs outline-none focus:border-accent-500 dark:border-ink-700"
        />
        <input
          value={block.alt ?? ""}
          onChange={(e) => onPatch({ alt: e.target.value })}
          placeholder="Alt text (optional)"
          className="mt-2 w-full rounded border border-ink-200 bg-transparent px-2 py-1.5 text-xs outline-none focus:border-accent-500 dark:border-ink-700"
        />
        {block.content.trim() && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={block.content.trim()} alt={block.alt ?? ""} className="mt-3 max-h-64 rounded-lg" />
        )}
      </div>
    );
  }

  const isCallout = block.type === "callout";
  const isQuote = block.type === "quote";
  const isCode = block.type === "code";
  const isList = block.type === "bullet" || block.type === "numbered";

  return (
    <div className="group relative">
      {controls}
      <div
        className={
          isCallout
            ? "flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 dark:border-amber-500/30 dark:bg-amber-500/10"
            : isQuote
              ? "border-l-4 border-ink-200 pl-4 dark:border-ink-700"
              : isCode
                ? "rounded-lg bg-ink-900 p-3 dark:bg-ink-900"
                : isList
                  ? "flex gap-2"
                  : ""
        }
      >
        {isCallout && <span aria-hidden>💡</span>}
        {isList && (
          <span className="select-none pt-[3px] text-ink-400">
            {block.type === "bullet" ? "•" : "1."}
          </span>
        )}
        {isCode && (
          <input
            value={block.lang ?? ""}
            onChange={(e) => onPatch({ lang: e.target.value })}
            placeholder="language"
            className="mb-2 block w-32 rounded border border-ink-700 bg-transparent px-2 py-0.5 font-mono text-[11px] text-ink-300 outline-none focus:border-accent-500"
          />
        )}
        <textarea
          ref={registerRef}
          value={block.content}
          onChange={(e) => {
            onChange(e.target.value);
            autoResize(e.target);
          }}
          onKeyDown={onKeyDown}
          onFocus={(e) => autoResize(e.target)}
          rows={1}
          placeholder={BLOCK_PLACEHOLDER[block.type]}
          className={`block w-full resize-none overflow-hidden bg-transparent leading-7 outline-none placeholder:text-ink-300 dark:placeholder:text-ink-600 ${TEXT_STYLE[block.type] ?? "text-[15px]"} ${isCode ? "text-ink-100" : ""}`}
        />
      </div>

      {menuOpen && menuOptions.length > 0 && (
        <div className="absolute left-0 top-full z-30 mt-1 w-72 overflow-hidden rounded-xl border border-ink-200 bg-white shadow-xl dark:border-ink-700 dark:bg-ink-900">
          <p className="border-b border-ink-100 px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400 dark:border-ink-800">
            Blocks
          </p>
          <div className="max-h-72 overflow-y-auto p-1">
            {menuOptions.map((option, i) => (
              <button
                key={option.type}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onMenuPick(option.type)}
                onMouseEnter={() => onMenuHover(i)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${
                  i === menuIndex
                    ? "bg-accent-50 dark:bg-accent-500/15"
                    : "hover:bg-ink-50 dark:hover:bg-ink-800"
                }`}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-ink-200 font-mono text-xs text-ink-500 dark:border-ink-700 dark:text-ink-300">
                  {option.icon}
                </span>
                <span>
                  <span className="block text-sm font-medium">{option.label}</span>
                  <span className="block text-xs text-ink-400">{option.hint}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
