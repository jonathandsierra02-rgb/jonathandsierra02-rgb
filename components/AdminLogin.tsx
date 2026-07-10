"use client";

import { useActionState } from "react";
import { adminLogin, type ActionState } from "@/app/actions";

export default function AdminLogin() {
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    adminLogin,
    {}
  );

  return (
    <div className="mx-auto max-w-sm px-6 py-24">
      <h1 className="text-2xl font-bold tracking-tight">Admin access</h1>
      <p className="mt-2 text-sm text-ink-500">
        Enter the admin password to manage pages, permissions and deletions.
      </p>
      <form action={formAction} className="mt-6 space-y-4">
        <input
          type="password"
          name="password"
          required
          autoFocus
          placeholder="Password"
          className="w-full rounded-lg border border-ink-200 bg-transparent px-3 py-2 text-sm outline-none focus:border-accent-500 dark:border-ink-700"
        />
        {state.error && (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-50 dark:bg-ink-100 dark:text-ink-900 dark:hover:bg-white"
        >
          {pending ? "Checking…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
