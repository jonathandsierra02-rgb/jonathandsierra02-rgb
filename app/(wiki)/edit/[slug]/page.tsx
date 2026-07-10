import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Editor from "@/components/Editor";
import { updatePage } from "@/app/actions";
import { getPageBySlug, listPages } from "@/lib/data";
import { markdownToBlocks } from "@/lib/blocks";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Edit ${slug}` };
}

export default async function EditPage({ params }: Props) {
  const { slug } = await params;
  const [page, pages] = await Promise.all([getPageBySlug(slug), listPages()]);
  if (!page) notFound();

  const parents = pages.map((p) => ({ id: p.id, title: p.title }));

  return (
    <Editor
      action={updatePage}
      parents={parents}
      submitLabel="Save changes"
      initial={{
        id: page.id,
        title: page.title,
        slug: page.slug,
        parent_id: page.parent_id,
        is_public: page.is_public,
        blocks: markdownToBlocks(page.content),
      }}
    />
  );
}
