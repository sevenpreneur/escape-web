"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import LogoIcon from "@/components/icons/logo";

interface AdminForbiddenProps {
  email: string;
  fullName: string;
}

export default function AdminForbidden({
  email,
  fullName,
}: AdminForbiddenProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSwitchAccount() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.replace("/auth/login?redirectTo=%2Fadmin%2Fdashboard%2Fevents");
      router.refresh();
    } catch {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#0e0f12] text-[#f4f4f5] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#30333c] bg-[#16181d] p-8 text-center shadow-2xl">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl border border-[#663036] bg-[#382024]">
          <LogoIcon width="28" height="28" fill="#f27b80" />
        </div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#f27b80]">
          403 · Akses Terbatas
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
          Akses Admin Diperlukan
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#a8aab5]">
          Anda masuk sebagai{" "}
          <span className="font-medium text-white">{fullName}</span> (
          <span className="text-zinc-300">{email}</span>) dengan peran{" "}
          <span className="inline-block rounded bg-[#24272e] px-1.5 py-0.5 text-xs font-semibold text-zinc-200">
            user
          </span>
          . Hanya akun dengan peran{" "}
          <span className="inline-block rounded bg-[#382024] px-1.5 py-0.5 text-xs font-semibold text-[#f27b80]">
            admin
          </span>{" "}
          yang dapat mengakses halaman ini.
        </p>

        <div className="mt-8 flex flex-col gap-3">
          <button
            type="button"
            onClick={handleSwitchAccount}
            disabled={signingOut}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[#c43139] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#aa252d] disabled:opacity-50"
          >
            {signingOut ? "Mengalihkan..." : "Keluar & Ganti Akun Google"}
          </button>
          <Link
            href="/"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-[#30333c] bg-[#20232a] px-4 py-2.5 text-sm font-semibold text-[#f4f4f5] transition-colors hover:bg-[#2b2f38]"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
