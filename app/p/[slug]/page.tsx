import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getPublicPageBySlug } from "@/lib/data";
import { renderMarkdown } from "@/lib/markdown";
import { siteTitle } from "@/lib/site";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);
  return { title: page?.title ?? "Not found" };
}

/** Public, no-auth rendering of pages marked public. */
export default async function PublicPage({ params }: Props) {
  const { slug } = await params;
  const page = await getPublicPageBySlug(slug);
  if (!page) notFound();

  const rendered = await renderMarkdown(page.content);

  return (
    <div className="min-h-screen">
      <header className="border-b border-ink-100 dark:border-ink-800">
        <div className="mx-auto flex h-14 max-w-prose items-center px-6 font-semibold tracking-tight">
          {siteTitle}
        </div>
      </header>
      <article className="mx-auto max-w-prose px-6 py-10 md:py-14">
        <h1 className="text-3xl font-bold tracking-tight">{page.title}</h1>
        <p className="mt-2 text-xs text-ink-400">
          Updated {new Date(page.updated_at).toLocaleDateString()}
        </p>
        <div className="prose-wiki mt-8">{rendered}</div>
      </article>
    </div>
  );
}
