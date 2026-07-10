import type { Metadata } from "next";
import { isAdmin } from "@/lib/auth";
import { listPages } from "@/lib/data";
import AdminDashboard from "@/components/AdminDashboard";
import AdminLogin from "@/components/AdminLogin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  if (!(await isAdmin())) {
    return <AdminLogin />;
  }

  const pages = await listPages();
  return <AdminDashboard pages={pages} />;
}
