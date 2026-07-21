export default function SetupNotice() {
  return (
    <div className="mx-auto max-w-prose px-6 py-16">
      <h1 className="text-2xl font-bold">Almost there — connect Supabase</h1>
      <p className="mt-4 text-ink-600 dark:text-ink-300">
        The wiki can&apos;t reach its database yet. Set these environment
        variables (locally in <code className="rounded bg-ink-100 px-1 dark:bg-ink-800">.env.local</code>,
        or in Vercel → Project → Settings → Environment Variables):
      </p>
      <pre className="mt-4 overflow-x-auto rounded-lg bg-ink-900 p-4 text-sm text-ink-100">
        {`NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # recommended
ADMIN_PASSWORD=your-admin-password
NEXT_PUBLIC_DISPLAY_NAME=Your Name`}
      </pre>
      <p className="mt-4 text-ink-600 dark:text-ink-300">
        Then run the SQL in{" "}
        <code className="rounded bg-ink-100 px-1 dark:bg-ink-800">supabase/schema.sql</code>{" "}
        in your Supabase project&apos;s SQL editor and redeploy.
      </p>
    </div>
  );
}
