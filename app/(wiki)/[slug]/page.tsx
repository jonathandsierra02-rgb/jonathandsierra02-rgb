import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPageBySlug, listPages } from "@/lib/data";
import { renderMarkdown } from "@/lib/markdown";
import { isAdmin } from "@/lib/auth";
import PublicBadge from "@/components/PublicBadge";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  return { title: page?.title ?? "Not found" };
}

export default async function WikiPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) notFound();

  const [rendered, pages, admin] = await Promise.all([
    renderMarkdown(page.content),
    listPages(),
    isAdmin(),
  ]);

  const byId = new Map(pages.map((p) => [p.id, p]));
  const crumbs: { slug: string; title: string }[] = [];
  let cursor = page.parent_id;
  while (cursor && byId.has(cursor) && crumbs.length < 10) {
    const parent = byId.get(cursor)!;
    crumbs.unshift({ slug: parent.slug, title: parent.title });
    cursor = parent.parent_id;
  }

  const children = pages
    .filter((p) => p.parent_id === page.id)
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <article className="mx-auto max-w-prose px-6 py-10 md:py-14">
      <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-sm text-ink-400">
        <Link href="/" className="hover:text-ink-600 dark:hover:text-ink-200">
          Home
        </Link>
        {crumbs.map((c) => (
          <span key={c.slug} className="flex items-center gap-1.5">
            <span>/</span>
            <Link
              href={`/${c.slug}`}
              className="hover:text-ink-600 dark:hover:text-ink-200"
            >
              {c.title}
            </Link>
          </span>
        ))}
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
        <div className="flex items-center gap-2">
          <PublicBadge page={page} canToggle={admin} />
          <Link
            href={`/edit/${page.slug}`}
            className="rounded-lg border border-ink-200 px-3 py-1.5 text-sm hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
          >
            Edit
          </Link>
        </div>
      </div>
      <p className="mt-2 text-xs text-ink-400">
        Updated {new Date(page.updated_at).toLocaleString()}
      </p>

      <div className="prose-wiki mt-8">{rendered}</div>

      {children.length > 0 && (
        <section className="mt-12 border-t border-ink-100 pt-6 dark:border-ink-800">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-400">
            Sub-pages
          </h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {children.map((child) => (
              <li key={child.id}>
                <Link
                  href={`/${child.slug}`}
                  className="block rounded-lg border border-ink-200 px-4 py-3 text-sm font-medium hover:border-accent-500 hover:text-accent-600 dark:border-ink-700"
                >
                  {child.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
