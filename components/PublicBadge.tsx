"use client";

import { useState, useTransition } from "react";
import { setPagePublic } from "@/app/actions";
import type { Page } from "@/lib/types";

/**
 * Shows the page's visibility. Admins can toggle it; everyone else sees a
 * read-only badge (public pages get a link to their public URL).
 */
export default function PublicBadge({
  page,
  canToggle,
}: {
  page: Pick<Page, "id" | "slug" | "is_public">;
  canToggle: boolean;
}) {
  const [isPublic, setIsPublic] = useState(page.is_public);
  const [pending, startTransition] = useTransition();

  const badge = isPublic ? (
    <a
      href={`/p/${page.slug}`}
      target="_blank"
      rel="noreferrer"
      className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400"
      title="Open the public version"
    >
      Public ↗
    </a>
  ) : (
    <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-500 dark:bg-ink-800 dark:text-ink-300">
      Private
    </span>
  );

  if (!canToggle) return badge;

  return (
    <span className="flex items-center gap-2">
      {badge}
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const next = !isPublic;
            const result = await setPagePublic(page.id, next);
            if (!result.error) setIsPublic(next);
          })
        }
        className="rounded-lg border border-ink-200 px-2.5 py-1 text-xs hover:bg-ink-50 disabled:opacity-50 dark:border-ink-700 dark:hover:bg-ink-800"
      >
        {pending ? "…" : isPublic ? "Make private" : "Make public"}
      </button>
    </span>
  );
}
