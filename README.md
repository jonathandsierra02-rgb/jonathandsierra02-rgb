# Markdown Wiki

A Notion-style markdown wiki built with **Next.js (App Router) + Tailwind + MDX + Supabase**.

## Features

- **`/`** — homepage with a sidebar tree of all pages, organized into folders via `parent_id`.
- **`/[slug]`** — pages rendered from markdown/MDX: headings, lists, tables, code blocks with syntax highlighting, images, embeds (`<YouTube id="…" />`, `<Embed src="…" />`, `<Callout>…</Callout>`), and `[[Wiki Links]]` between pages.
- **`/new`** — block editor with slash commands: type `/` in an empty block for headings, lists, code, images, dividers and callouts. Markdown shortcuts (`# `, `- `, `> `, ` ``` `) work too. Content is stored as plain markdown.
- **`/edit/[slug]`** — edit an existing page in the same editor.
- **Cmd+K / Ctrl+K** — command palette with Postgres full-text search across titles and content.
- **Public/private toggle** per page. Public pages render at **`/p/[slug]`** with no auth and no wiki chrome.
- **`/admin`** — password-protected dashboard: filter pages, toggle visibility, bulk delete, edit.
- Mobile responsive (collapsible sidebar drawer), dark-mode aware.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the contents of [`supabase/schema.sql`](supabase/schema.sql).
   It creates the `pages` table (`id, slug, title, content, parent_id, is_public, created_at, updated_at`)
   plus a generated `fts` tsvector column and GIN index for full-text search.

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | *(recommended)* service-role key; keeps RLS locked down since all data access happens server-side |
| `ADMIN_PASSWORD` | Password for `/admin` |
| `NEXT_PUBLIC_DISPLAY_NAME` | Your display name, shown in the header |

> If you skip the service role key, uncomment "OPTION B" in `supabase/schema.sql`
> so the anon key can read/write. Note that this allows writes via the Supabase
> REST API for anyone holding the anon key.

### 3. Run locally

```bash
npm install
npm run dev
```

### 4. Deploy to Vercel

1. Push this repo to GitHub.
2. [Import it into Vercel](https://vercel.com/new) — the Next.js preset needs no extra config.
3. Add the environment variables from step 2 in **Project → Settings → Environment Variables**.
4. Deploy.

## Notes

- Slugs are auto-generated from titles and must be unique; `new`, `admin`, `edit`, `p`, and `api` are reserved.
- Deleting a page re-parents its children to the top level, so nothing is orphaned.
- "Folders" are just pages with children — any page can contain sub-pages.
