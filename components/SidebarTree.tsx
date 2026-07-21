"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { TreeNode } from "@/lib/types";

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-3.5 w-3.5 shrink-0 text-ink-400 transition-transform ${open ? "rotate-90" : ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
    >
      <path d="M6 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TreeItem({ node, depth }: { node: TreeNode; depth: number }) {
  const pathname = usePathname();
  const href = `/${node.page.slug}`;
  const active = pathname === href;
  const hasChildren = node.children.length > 0;
  const [open, setOpen] = useState(true);

  return (
    <li>
      <div
        className={`group flex items-center gap-1 rounded-md pr-2 text-sm ${
          active
            ? "bg-accent-50 font-medium text-accent-700 dark:bg-accent-500/15 dark:text-accent-500"
            : "text-ink-700 hover:bg-ink-100 dark:text-ink-200 dark:hover:bg-ink-800"
        }`}
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Collapse" : "Expand"}
            className="rounded p-0.5 hover:bg-ink-200/60 dark:hover:bg-ink-700"
          >
            <ChevronIcon open={open} />
          </button>
        ) : (
          <span className="w-[18px] shrink-0 text-center text-xs text-ink-300 dark:text-ink-600">
            •
          </span>
        )}
        <Link href={href} className="min-w-0 flex-1 truncate py-1.5">
          {node.page.title}
          {node.page.is_public && (
            <span
              title="Public page"
              className="ml-1.5 align-middle text-[10px] text-emerald-600 dark:text-emerald-400"
            >
              ●
            </span>
          )}
        </Link>
      </div>
      {hasChildren && open && (
        <ul>
          {node.children.map((child) => (
            <TreeItem key={child.page.id} node={child} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function SidebarTree({ tree }: { tree: TreeNode[] }) {
  if (tree.length === 0) {
    return (
      <p className="px-2 py-4 text-sm text-ink-400">
        No pages yet. Create your first one!
      </p>
    );
  }
  return (
    <ul className="space-y-0.5">
      {tree.map((node) => (
        <TreeItem key={node.page.id} node={node} depth={0} />
      ))}
    </ul>
  );
}
