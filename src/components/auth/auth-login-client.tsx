"use client";

import { GoogleOAuthProvider, useGoogleLogin } from "@react-oauth/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import LogoIcon from "@/components/icons/logo";
import type { SessionUser } from "@/lib/auth/session";

interface AuthLoginClientProps {
  googleClientId: string;
  redirectTo?: string;
  initialUser: SessionUser | null;
}

function GoogleLogoSvg() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3a7.17 7.17 0 0 1-10.68-3.77H1.39v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.38 14.32a7.22 7.22 0 0 1 0-4.64v-3.1H1.39a12 12 0 0 0 0 10.84l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.39 6.58l3.99 3.1A7.16 7.16 0 0 1 12 4.75z"
      />
    </svg>
  );
}

function SpinnerSvg() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 animate-spin text-zinc-700"
      fill="none"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-90"
        fill="currentColor"
        d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z"
      />
    </svg>
  );
}

interface GoogleLoginButtonProps {
  disabled: boolean;
  isLoading: boolean;
  onStart: () => void;
  onCodeReceived: (code: string) => Promise<void>;
  onError: (message: string) => void;
}

function GoogleLoginButton({
  disabled,
  isLoading,
  onStart,
  onCodeReceived,
  onError,
}: GoogleLoginButtonProps) {
  const login = useGoogleLogin({
    flow: "auth-code",
    onSuccess: async (codeResponse) => {
      if (!codeResponse.code) {
        onError("Gagal mendapatkan kode otorisasi dari Google.");
        return;
      }
      await onCodeReceived(codeResponse.code);
    },
    onError: (err) => {
      onError(
        err.error_description ||
          "Login Google dibatalkan atau gagal. Silakan coba lagi."
      );
    },
    onNonOAuthError: () => {
      onError("Popup login Google ditutup sebelum selesai.");
    },
  });

  return (
    <button
      type="button"
      disabled={disabled || isLoading}
      onClick={() => {
        onStart();
        login();
      }}
      className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-zinc-900 shadow-sm transition-all hover:bg-zinc-100 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isLoading ? <SpinnerSvg /> : <GoogleLogoSvg />}
      <span>{isLoading ? "Memverifikasi akun..." : "Masuk dengan Google"}</span>
    </button>
  );
}

export default function AuthLoginClient({
  googleClientId,
  redirectTo,
  initialUser,
}: AuthLoginClientProps) {
  const router = useRouter();
  const [signedInUser, setSignedInUser] = useState<SessionUser | null>(
    initialUser
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const wantsAdmin = Boolean(redirectTo && redirectTo.startsWith("/admin"));

  async function handleCodeReceived(code: string) {
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/callback/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      const result = (await response.json().catch(() => null)) as {
        status?: number;
        message?: string;
        user?: SessionUser;
      } | null;

      if (!response.ok || result?.status !== 200 || !result.user) {
        setError(result?.message || "Gagal masuk dengan akun Google.");
        setIsLoading(false);
        return;
      }

      const user = result.user;

      if (user.role === "admin") {
        router.replace(redirectTo || "/admin/dashboard/events");
        router.refresh();
        return;
      }

      if (wantsAdmin) {
        setSignedInUser(user);
        setIsLoading(false);
        router.refresh();
        return;
      }

      router.replace(redirectTo || "/");
      router.refresh();
    } catch {
      setError("Terjadi kesalahan jaringan. Silakan coba lagi.");
      setIsLoading(false);
    }
  }

  async function handleLogout() {
    setIsSigningOut(true);
    setError(null);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      setSignedInUser(null);
      router.refresh();
    } catch {
      setError("Gagal keluar dari akun. Silakan coba lagi.");
    } finally {
      setIsSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh w-full bg-[#0e0f12] text-[#f4f4f5] grid lg:grid-cols-2">
      {/* Brand panel (desktop) */}
      <div className="relative hidden overflow-hidden border-r border-white/10 bg-[#111216] p-12 lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-28 h-[460px] w-[460px] rounded-full bg-[#c43139]/20 blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -right-20 h-[420px] w-[420px] rounded-full bg-[#fcfae1]/10 blur-[120px]"
        />

        <Link
          href="/"
          className="relative z-10 inline-flex w-fit items-center gap-3"
        >
          <LogoIcon width="34" height="34" fill="#f27b80" />
          <span className="text-lg font-bold tracking-[0.2em] uppercase text-[#fcfae1]">
            Escape
          </span>
        </Link>

        <div className="relative z-10 max-w-md space-y-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#f27b80]">
            Escape Access Portal
          </p>
          <h2 className="text-4xl font-bold leading-tight tracking-tight text-[#fcfae1]">
            Ruang aman untuk bertumbuh dan berbagi cerita.
          </h2>
          <p className="text-sm leading-relaxed text-[#a8aab5]">
            Masuk dengan akun Google Anda untuk mengakses fitur terdaftar atau
            mengelola konten melalui Escape CMS bagi akun admin.
          </p>
        </div>

        <p className="relative z-10 text-xs text-[#6e707a]">
          &copy; {new Date().getFullYear()} Escape. All rights reserved.
        </p>
      </div>

      {/* Login form side */}
      <div className="flex flex-col items-center justify-center px-5 py-12 sm:px-8">
        <div className="w-full max-w-md rounded-2xl border border-[#30333c] bg-[#16181d] p-7 shadow-2xl sm:p-9">
          <div className="mb-8 flex flex-col items-center text-center">
            <Link
              href="/"
              className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-[#663036] bg-[#382024]"
              aria-label="Escape Beranda"
            >
              <LogoIcon width="28" height="28" fill="#f27b80" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Masuk ke Escape
            </h1>
            <p className="mt-2 text-sm text-[#a8aab5]">
              {wantsAdmin
                ? "Gunakan akun Google yang terdaftar sebagai admin untuk melanjutkan ke CMS."
                : "Gunakan akun Google Anda untuk masuk dengan cepat dan aman."}
            </p>
          </div>

          {signedInUser ? (
            <div className="space-y-5">
              <div className="rounded-xl border border-[#3b3f49] bg-[#1d2026] p-4">
                <p className="text-xs font-medium uppercase tracking-wider text-[#a8aab5]">
                  Sedang masuk sebagai
                </p>
                <p className="mt-1.5 text-sm font-semibold text-white">
                  {signedInUser.full_name}
                </p>
                <p className="text-xs text-[#a8aab5]">{signedInUser.email}</p>
                <span className="mt-2 inline-block rounded-md border border-[#3b3f49] bg-[#24272e] px-2 py-0.5 text-[11px] font-medium text-zinc-200">
                  Role: {signedInUser.role}
                </span>
              </div>

              {wantsAdmin && signedInUser.role !== "admin" && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#70404b] bg-[#2e1d24] p-3.5 text-xs leading-relaxed text-[#fecdd3]"
                >
                  Akun Google ini terdaftar dengan peran{" "}
                  <strong>user</strong> dan belum memiliki akses ke halaman{" "}
                  <code>/admin</code>. Silakan ganti ke akun admin atau kembali
                  ke beranda.
                </div>
              )}

              <div className="flex flex-col gap-3">
                <Link
                  href="/"
                  className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#c43139] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#aa252d]"
                >
                  Lanjutkan ke Beranda
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isSigningOut}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-[#30333c] bg-[#20232a] px-4 py-2.5 text-sm font-semibold text-[#f4f4f5] transition-colors hover:bg-[#2b2f38] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSigningOut ? "Keluar..." : "Keluar & Ganti Akun Google"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {googleClientId ? (
                <GoogleOAuthProvider clientId={googleClientId}>
                  <GoogleLoginButton
                    disabled={isLoading}
                    isLoading={isLoading}
                    onStart={() => setError(null)}
                    onCodeReceived={handleCodeReceived}
                    onError={(msg) => {
                      setIsLoading(false);
                      setError(msg);
                    }}
                  />
                </GoogleOAuthProvider>
              ) : (
                <div
                  role="alert"
                  className="rounded-xl border border-[#70404b] bg-[#2e1d24] p-4 text-xs text-[#fecdd3]"
                >
                  Konfigurasi <code>GOOGLE_OAUTH_ID</code> belum tersedia di
                  environment server.
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#70404b] bg-[#2e1d24] p-3.5 text-xs leading-relaxed text-[#fecdd3]"
                >
                  {error}
                </div>
              )}

              <div className="pt-2 text-center">
                <Link
                  href="/"
                  className="text-xs text-[#a8aab5] transition-colors hover:text-white"
                >
                  &larr; Kembali ke beranda Escape
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
