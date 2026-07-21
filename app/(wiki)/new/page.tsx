import type { Metadata } from "next";
import Editor from "@/components/Editor";
import { createPage } from "@/app/actions";
import { listPages } from "@/lib/data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "New page" };

export default async function NewPage() {
  const pages = await listPages();
  const parents = pages.map((p) => ({ id: p.id, title: p.title }));

  return <Editor action={createPage} parents={parents} submitLabel="Create page" />;
}
