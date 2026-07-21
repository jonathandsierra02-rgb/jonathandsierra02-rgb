import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-prose px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="mt-3 text-ink-500">
        This page doesn&apos;t exist yet — maybe it&apos;s waiting for you to
        write it.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link
          href="/new"
          className="rounded-lg bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-ink-100 dark:text-ink-900"
        >
          Create it
        </Link>
        <Link
          href="/"
          className="rounded-lg border border-ink-200 px-4 py-2 text-sm hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
        >
          Go home
        </Link>
      </div>
    </div>
  );
}
