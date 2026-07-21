import Link from "next/link";
import { listPages } from "@/lib/data";
import { displayName } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const pages = await listPages();
  const recent = [...pages]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 8);

  return (
    <div className="mx-auto max-w-prose px-6 py-10 md:py-16">
      <h1 className="text-3xl font-bold tracking-tight">
        Welcome to {displayName}&apos;s wiki
      </h1>
      <p className="mt-3 text-ink-600 dark:text-ink-300">
        Browse pages in the sidebar, press{" "}
        <kbd className="rounded border border-ink-200 px-1.5 py-0.5 text-xs dark:border-ink-700">
          ⌘K
        </kbd>{" "}
        to search everything, or start writing.
      </p>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/new"
          className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-ink-100 dark:text-ink-900 dark:hover:bg-white"
        >
          + New page
        </Link>
        <Link
          href="/admin"
          className="rounded-lg border border-ink-200 px-4 py-2 text-sm font-medium hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
        >
          Manage pages
        </Link>
      </div>

      {recent.length > 0 && (
        <section className="mt-12">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-400">
            Recently updated
          </h2>
          <ul className="mt-3 divide-y divide-ink-100 dark:divide-ink-800">
            {recent.map((page) => (
              <li key={page.id}>
                <Link
                  href={`/${page.slug}`}
                  className="flex items-baseline justify-between gap-4 py-2.5 hover:text-accent-600 dark:hover:text-accent-500"
                >
                  <span className="min-w-0 truncate font-medium">
                    {page.title}
                  </span>
                  <span className="shrink-0 text-xs text-ink-400">
                    {new Date(page.updated_at).toLocaleDateString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pages.length === 0 && (
        <p className="mt-12 rounded-lg border border-dashed border-ink-200 p-6 text-sm text-ink-500 dark:border-ink-700">
          This wiki is empty. Hit <strong>New page</strong> to create the first
          one — type <code>/</code> in the editor for headings, lists, code,
          images, dividers and callouts.
        </p>
      )}
    </div>
  );
}
