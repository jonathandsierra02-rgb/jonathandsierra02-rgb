"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { adminLogout, deletePages, setPagePublic } from "@/app/actions";
import type { PageSummary } from "@/lib/types";

export default function AdminDashboard({ pages }: { pages: PageSummary[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const byId = useMemo(() => new Map(pages.map((p) => [p.id, p])), [pages]);
  const visible = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = q
      ? pages.filter(
          (p) => p.title.toLowerCase().includes(q) || p.slug.includes(q)
        )
      : pages;
    return [...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }, [pages, filter]);

  const allVisibleSelected =
    visible.length > 0 && visible.every((p) => selected.has(p.id));

  const toggleAll = () => {
    setSelected((prev) => {
      if (allVisibleSelected) return new Set();
      const next = new Set(prev);
      visible.forEach((p) => next.add(p.id));
      return next;
    });
  };

  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const runBulkDelete = () => {
    const ids = [...selected];
    const titles = ids
      .map((id) => byId.get(id)?.title ?? id)
      .slice(0, 5)
      .join(", ");
    const more = ids.length > 5 ? ` and ${ids.length - 5} more` : "";
    if (!window.confirm(`Delete ${ids.length} page(s): ${titles}${more}? This cannot be undone.`)) {
      return;
    }
    startTransition(async () => {
      const result = await deletePages(ids);
      if (result.error) {
        setError(result.error);
      } else {
        setError(null);
        setSelected(new Set());
        router.refresh();
      }
    });
  };

  const togglePublic = (page: PageSummary) => {
    startTransition(async () => {
      const result = await setPagePublic(page.id, !page.is_public);
      if (result.error) setError(result.error);
      else {
        setError(null);
        router.refresh();
      }
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Admin</h1>
          <p className="mt-1 text-sm text-ink-500">
            {pages.length} page{pages.length === 1 ? "" : "s"} ·{" "}
            {pages.filter((p) => p.is_public).length} public
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/new"
            className="rounded-lg bg-ink-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-ink-700 dark:bg-ink-100 dark:text-ink-900"
          >
            + New page
          </Link>
          <form action={adminLogout}>
            <button
              type="submit"
              className="rounded-lg border border-ink-200 px-3 py-1.5 text-sm hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by title or slug…"
          className="w-64 max-w-full rounded-lg border border-ink-200 bg-transparent px-3 py-1.5 text-sm outline-none focus:border-accent-500 dark:border-ink-700"
        />
        <button
          type="button"
          disabled={selected.size === 0 || pending}
          onClick={runBulkDelete}
          className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-40"
        >
          Delete selected ({selected.size})
        </button>
      </div>

      {error && (
        <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-xl border border-ink-200 dark:border-ink-800">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50 text-left text-xs uppercase tracking-wider text-ink-400 dark:border-ink-800 dark:bg-ink-900">
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAll}
                  aria-label="Select all"
                  className="h-4 w-4 accent-accent-600"
                />
              </th>
              <th className="px-3 py-2.5 font-semibold">Title</th>
              <th className="px-3 py-2.5 font-semibold">Slug</th>
              <th className="px-3 py-2.5 font-semibold">Folder</th>
              <th className="px-3 py-2.5 font-semibold">Visibility</th>
              <th className="px-3 py-2.5 font-semibold">Updated</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 dark:divide-ink-800">
            {visible.map((page) => (
              <tr key={page.id} className="hover:bg-ink-50/60 dark:hover:bg-ink-900/60">
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.has(page.id)}
                    onChange={() => toggleOne(page.id)}
                    aria-label={`Select ${page.title}`}
                    className="h-4 w-4 accent-accent-600"
                  />
                </td>
                <td className="px-3 py-2.5 font-medium">
                  <Link href={`/${page.slug}`} className="hover:text-accent-600">
                    {page.title}
                  </Link>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-ink-500">
                  /{page.slug}
                </td>
                <td className="px-3 py-2.5 text-ink-500">
                  {page.parent_id ? byId.get(page.parent_id)?.title ?? "—" : "—"}
                </td>
                <td className="px-3 py-2.5">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => togglePublic(page)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${
                      page.is_public
                        ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : "bg-ink-100 text-ink-500 hover:bg-ink-200 dark:bg-ink-800 dark:text-ink-300"
                    }`}
                    title="Toggle public/private"
                  >
                    {page.is_public ? "Public" : "Private"}
                  </button>
                </td>
                <td className="px-3 py-2.5 text-xs text-ink-400">
                  {new Date(page.updated_at).toLocaleDateString()}
                </td>
                <td className="px-3 py-2.5 text-right">
                  <Link
                    href={`/edit/${page.slug}`}
                    className="text-xs text-accent-600 hover:underline"
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-8 text-center text-ink-400">
                  No pages match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
