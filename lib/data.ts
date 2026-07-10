import { getSupabase } from "./supabase";
import type { Page, PageSummary, SearchResult } from "./types";

const SUMMARY_COLUMNS =
  "id, slug, title, parent_id, is_public, created_at, updated_at";

export async function listPages(): Promise<PageSummary[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("pages")
    .select(SUMMARY_COLUMNS)
    .order("title");
  if (error) throw new Error(`Failed to list pages: ${error.message}`);
  return data ?? [];
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error(`Failed to load page: ${error.message}`);
  return data;
}

export async function getPublicPageBySlug(slug: string): Promise<Page | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle();
  if (error) throw new Error(`Failed to load page: ${error.message}`);
  return data;
}

function makeSnippet(content: string, query: string): string {
  const plain = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*`\[\]()!-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const lower = plain.toLowerCase();
  const firstTerm = query.toLowerCase().split(/\s+/)[0] ?? "";
  const idx = firstTerm ? lower.indexOf(firstTerm) : -1;
  const start = idx === -1 ? 0 : Math.max(0, idx - 60);
  const snippet = plain.slice(start, start + 160);
  return (start > 0 ? "…" : "") + snippet + (plain.length > start + 160 ? "…" : "");
}

/**
 * Full-text search over title + content. Prefers the Postgres tsvector
 * column (see supabase/schema.sql); falls back to ILIKE if the column or
 * index hasn't been created.
 */
export async function searchPages(query: string): Promise<SearchResult[]> {
  const supabase = getSupabase();
  if (!supabase || !query.trim()) return [];

  let rows: Pick<Page, "id" | "slug" | "title" | "content" | "is_public">[] = [];

  const fts = await supabase
    .from("pages")
    .select("id, slug, title, content, is_public")
    .textSearch("fts", query, { type: "websearch", config: "english" })
    .limit(20);

  if (!fts.error && fts.data) {
    rows = fts.data;
  } else {
    const pattern = `%${query.replace(/[%_]/g, "\\$&")}%`;
    const like = await supabase
      .from("pages")
      .select("id, slug, title, content, is_public")
      .or(`title.ilike.${pattern},content.ilike.${pattern}`)
      .limit(20);
    if (like.error) throw new Error(`Search failed: ${like.error.message}`);
    rows = like.data ?? [];
  }

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    is_public: r.is_public,
    snippet: makeSnippet(r.content ?? "", query),
  }));
}
