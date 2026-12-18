import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthLoginClient from "@/components/auth/auth-login-client";
import {
  getCurrentSessionUser,
  isValidRedirectUrl,
} from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login | Escape",
  description: "Masuk ke akun Escape menggunakan Google.",
  robots: {
    index: false,
    follow: false,
  },
};

interface AuthLoginPageProps {
  searchParams: Promise<{ redirectTo?: string | string[] }>;
}

export default async function AuthLoginPage({
  searchParams,
}: AuthLoginPageProps) {
  const params = await searchParams;
  const rawRedirect = Array.isArray(params.redirectTo)
    ? params.redirectTo[0]
    : params.redirectTo;
  const safeRedirect = isValidRedirectUrl(rawRedirect)
    ? rawRedirect!
    : undefined;

  const currentUser = await getCurrentSessionUser();

  if (currentUser?.role === "admin") {
    redirect(safeRedirect || "/admin/dashboard/events");
  }

  const googleClientId = (
    process.env.GOOGLE_OAUTH_ID ||
    process.env.NEXT_PUBLIC_GOOGLE_OAUTH_ID ||
    ""
  ).trim();

  return (
    <AuthLoginClient
      googleClientId={googleClientId}
      redirectTo={safeRedirect}
      initialUser={currentUser}
    />
  );
}
