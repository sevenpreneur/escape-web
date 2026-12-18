import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/admin-shell";
import { getCurrentSessionUser } from "@/lib/auth/session";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentSessionUser();

  if (!user || user.role !== "admin") {
    redirect("/auth/login?redirectTo=%2Fadmin%2Fdashboard%2Fevents");
  }

  return <AdminShell user={user}>{children}</AdminShell>;
}
