"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { TreeNode } from "@/lib/types";
import SidebarTree from "./SidebarTree";
import CommandPalette from "./CommandPalette";

function SearchButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event("wiki:open-search"))}
      className="flex items-center gap-2 rounded-lg border border-ink-200 px-3 py-1.5 text-sm text-ink-400 hover:border-ink-300 hover:text-ink-600 dark:border-ink-700 dark:hover:border-ink-600 dark:hover:text-ink-300"
    >
      <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75">
        <circle cx="9" cy="9" r="6" />
        <path d="m14 14 3.5 3.5" strokeLinecap="round" />
      </svg>
      <span className="hidden sm:inline">Search</span>
      <kbd className="hidden rounded border border-ink-200 px-1.5 text-[10px] dark:border-ink-700 sm:inline">
        ⌘K
      </kbd>
    </button>
  );
}

export default function AppShell({
  tree,
  siteTitle,
  children,
}: {
  tree: TreeNode[];
  siteTitle: string;
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  // Close the mobile drawer on navigation
  useEffect(() => {
    setSidebarOpen(false);
  }, [pathname]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <nav className="flex-1 overflow-y-auto p-3">
        <p className="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400">
          Pages
        </p>
        <SidebarTree tree={tree} />
      </nav>
      <div className="border-t border-ink-100 p-3 dark:border-ink-800">
        <Link
          href="/new"
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-ink-900 px-3 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-ink-100 dark:text-ink-900 dark:hover:bg-white"
        >
          <span className="text-base leading-none">+</span> New page
        </Link>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <CommandPalette />
      <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-ink-100 bg-white/90 px-4 backdrop-blur dark:border-ink-800 dark:bg-ink-950/90">
        <button
          type="button"
          className="rounded-lg p-1.5 hover:bg-ink-100 dark:hover:bg-ink-800 lg:hidden"
          onClick={() => setSidebarOpen((o) => !o)}
          aria-label="Toggle sidebar"
        >
          <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.75">
            <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />
          </svg>
        </button>
        <Link href="/" className="min-w-0 truncate font-semibold tracking-tight">
          {siteTitle}
        </Link>
        <div className="ml-auto flex items-center gap-2">
          <SearchButton />
          <Link
            href="/admin"
            className="rounded-lg px-2.5 py-1.5 text-sm text-ink-500 hover:bg-ink-100 hover:text-ink-800 dark:hover:bg-ink-800 dark:hover:text-ink-200"
          >
            Admin
          </Link>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop sidebar */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 border-r border-ink-100 dark:border-ink-800 lg:block">
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div
              className="absolute inset-0 bg-ink-950/40"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="absolute bottom-0 left-0 top-14 w-72 border-r border-ink-100 bg-white dark:border-ink-800 dark:bg-ink-950">
              {sidebar}
            </aside>
          </div>
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
