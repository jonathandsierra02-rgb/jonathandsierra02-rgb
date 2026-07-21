/** Route segments that can never be used as page slugs. */
export const RESERVED_SLUGS = new Set([
  "new",
  "admin",
  "edit",
  "api",
  "p",
  "_next",
  "favicon.ico",
]);

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function validateSlug(slug: string): string | null {
  if (!slug) return "Slug is required.";
  if (!/^[a-z0-9-]+$/.test(slug))
    return "Slug may only contain lowercase letters, numbers and hyphens.";
  if (RESERVED_SLUGS.has(slug)) return `"${slug}" is a reserved path.`;
  return null;
}
