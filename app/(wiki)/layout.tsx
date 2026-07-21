import AppShell from "@/components/AppShell";
import { listPages } from "@/lib/data";
import { buildTree } from "@/lib/tree";
import { siteTitle } from "@/lib/site";
import { supabaseConfigured } from "@/lib/supabase";
import SetupNotice from "@/components/SetupNotice";

export const dynamic = "force-dynamic";

export default async function WikiLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!supabaseConfigured) {
    return <SetupNotice />;
  }

  const pages = await listPages();
  const tree = buildTree(pages);

  return (
    <AppShell tree={tree} siteTitle={siteTitle}>
      {children}
    </AppShell>
  );
}
