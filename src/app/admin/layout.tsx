import { redirect } from "next/navigation";
import AdminForbidden from "@/components/admin/admin-forbidden";
import { getCurrentSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentSessionUser();

  if (!user) {
    redirect("/auth/login?redirectTo=%2Fadmin%2Fdashboard%2Fevents");
  }

  if (user.role !== "admin") {
    return <AdminForbidden email={user.email} fullName={user.full_name} />;
  }

  return <>{children}</>;
}
