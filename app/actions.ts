"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { slugify, validateSlug } from "@/lib/slug";
import {
  clearAdminCookie,
  isAdmin,
  setAdminCookie,
  verifyPassword,
} from "@/lib/auth";

export interface ActionState {
  error?: string;
}

interface PageInput {
  title: string;
  slug: string;
  content: string;
  parent_id: string | null;
  is_public: boolean;
}

function readPageInput(formData: FormData): PageInput | { error: string } {
  const title = String(formData.get("title") ?? "").trim();
  const rawSlug = String(formData.get("slug") ?? "").trim();
  const content = String(formData.get("content") ?? "");
  const parentId = String(formData.get("parent_id") ?? "");
  const isPublic = formData.get("is_public") === "on";

  if (!title) return { error: "Title is required." };
  const slug = rawSlug ? slugify(rawSlug) : slugify(title);
  const slugError = validateSlug(slug);
  if (slugError) return { error: slugError };

  return {
    title,
    slug,
    content,
    parent_id: parentId || null,
    is_public: isPublic,
  };
}

function revalidateAll(slug: string) {
  revalidatePath("/", "layout");
  revalidatePath(`/${slug}`);
  revalidatePath(`/p/${slug}`);
}

export async function createPage(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };

  const input = readPageInput(formData);
  if ("error" in input) return input;

  const { error } = await supabase.from("pages").insert(input);
  if (error) {
    if (error.code === "23505")
      return { error: `A page with slug "${input.slug}" already exists.` };
    return { error: error.message };
  }

  revalidateAll(input.slug);
  redirect(`/${input.slug}`);
}

export async function updatePage(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing page id." };

  const input = readPageInput(formData);
  if ("error" in input) return input;

  if (input.parent_id === id)
    return { error: "A page cannot be its own parent." };

  const { error } = await supabase
    .from("pages")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) {
    if (error.code === "23505")
      return { error: `A page with slug "${input.slug}" already exists.` };
    return { error: error.message };
  }

  revalidateAll(input.slug);
  redirect(`/${input.slug}`);
}

export async function setPagePublic(id: string, isPublic: boolean): Promise<ActionState> {
  if (!(await isAdmin())) return { error: "Not authorized." };
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };

  const { error } = await supabase
    .from("pages")
    .update({ is_public: isPublic, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return {};
}

export async function deletePages(ids: string[]): Promise<ActionState> {
  if (!(await isAdmin())) return { error: "Not authorized." };
  const supabase = getSupabase();
  if (!supabase) return { error: "Supabase is not configured." };
  if (ids.length === 0) return { error: "Nothing selected." };

  // Re-parent children of deleted pages to the root so they don't vanish.
  const { error: orphanError } = await supabase
    .from("pages")
    .update({ parent_id: null })
    .in("parent_id", ids);
  if (orphanError) return { error: orphanError.message };

  const { error } = await supabase.from("pages").delete().in("id", ids);
  if (error) return { error: error.message };

  revalidatePath("/", "layout");
  revalidatePath("/admin");
  return {};
}

export async function adminLogin(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  if (!process.env.ADMIN_PASSWORD)
    return { error: "ADMIN_PASSWORD is not set on the server." };
  if (!verifyPassword(password)) return { error: "Incorrect password." };
  await setAdminCookie();
  revalidatePath("/admin");
  return {};
}

export async function adminLogout(): Promise<void> {
  await clearAdminCookie();
  revalidatePath("/admin");
}
