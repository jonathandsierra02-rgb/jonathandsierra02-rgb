import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen max-w-prose flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold">404 — Not found</h1>
      <p className="mt-3 text-ink-500">
        This page doesn&apos;t exist or isn&apos;t public.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-lg border border-ink-200 px-4 py-2 text-sm hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
      >
        Go home
      </Link>
    </div>
  );
}
