-- Markdown wiki schema. Run this in the Supabase SQL editor.

create extension if not exists "pgcrypto";

create table if not exists public.pages (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null,
  content     text not null default '',
  parent_id   uuid references public.pages (id) on delete set null,
  is_public   boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  -- Full-text search over title + content, used by the Cmd+K palette.
  fts tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(content, '')), 'B')
  ) stored
);

create index if not exists pages_fts_idx on public.pages using gin (fts);
create index if not exists pages_parent_idx on public.pages (parent_id);
create index if not exists pages_slug_idx on public.pages (slug);

alter table public.pages enable row level security;

-- OPTION A (recommended): set SUPABASE_SERVICE_ROLE_KEY in the app so all
-- reads/writes happen server-side with the service role (which bypasses
-- RLS), and expose only public pages to the anon key:
create policy "anon can read public pages"
  on public.pages for select
  to anon
  using (is_public = true);

-- OPTION B: if you only configured the anon key, uncomment the policies
-- below so the app can read and write. Note this also allows anyone with
-- your anon key to write via the Supabase REST API directly.
--
-- create policy "anon full read"  on public.pages for select to anon using (true);
-- create policy "anon insert"     on public.pages for insert to anon with check (true);
-- create policy "anon update"     on public.pages for update to anon using (true);
-- create policy "anon delete"     on public.pages for delete to anon using (true);
