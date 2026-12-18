"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import LogoIcon from "@/components/icons/logo";
import type { SessionUser } from "@/lib/auth/session";
import { AdminIcon, type AdminIconName } from "./admin-ui";
import "./admin.css";

const navigation: {
  href: string;
  label: string;
  description: string;
  icon: AdminIconName;
  preview: string;
}[] = [
  {
    href: "/admin/dashboard/events",
    label: "Event & Hero",
    description: "Jadwal dan tampilan event",
    icon: "event",
    preview: "/offline",
  },
  {
    href: "/admin/dashboard/merchandise",
    label: "Merchandise",
    description: "Produk dan katalog",
    icon: "bag",
    preview: "/merchandise",
  },
  {
    href: "/admin/dashboard/online",
    label: "Online Page",
    description: "Hero, playlist, dan Spotify",
    icon: "play",
    preview: "/online",
  },
];

export default function AdminShell({
  children,
  user,
}: {
  children: ReactNode;
  user: SessionUser;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const active =
    navigation.find((item) => pathname.startsWith(item.href)) || navigation[0];

  async function signOut() {
    setSigningOut(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Logout failed");
      }
      localStorage.removeItem("escape_admin_auth");
      localStorage.removeItem("escape_admin_email");
      router.replace("/auth/login");
      router.refresh();
    } catch {
      setError("Belum berhasil keluar. Silakan coba lagi.");
      setSigningOut(false);
    }
  }

  function links() {
    return navigation.map((item) => (
      <Link
        key={item.href}
        href={item.href}
        className="cms-nav-item"
        aria-current={active.href === item.href ? "page" : undefined}
      >
        <AdminIcon name={item.icon} />
        <span className="min-w-0">
          <span className="block">{item.label}</span>
          <span className="cms-muted mt-1 hidden text-xs font-normal lg:block">
            {item.description}
          </span>
        </span>
      </Link>
    ));
  }

  return (
    <div className="escape-cms flex">
      <a
        href="#cms-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:p-3 focus:text-black"
      >
        Lewati navigasi
      </a>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-white/10 bg-[#111216] px-5 py-7 lg:flex">
        <Link
          href="/admin/dashboard/events"
          className="mb-12 flex items-center gap-3 px-2"
          aria-label="Escape CMS"
        >
          <LogoIcon width="34" height="34" fill="#f27b80" />
          <span>
            <span className="block text-base font-semibold tracking-wide">
              ESCAPE<span className="cms-muted ml-2 font-normal">CMS</span>
            </span>
            <span className="cms-muted mt-1 block text-xs">
              Content workspace
            </span>
          </span>
        </Link>
        <p className="cms-eyebrow mb-3 px-3">Konten website</p>
        <nav aria-label="Navigasi CMS" className="flex flex-col gap-2">
          {links()}
        </nav>
        <div className="mt-auto space-y-5 pt-10">
          <div className="cms-card p-4">
            <p className="truncate text-sm font-medium">{user.full_name}</p>
            <p className="cms-muted mt-1 truncate text-xs">{user.email}</p>
            <span className="cms-badge mt-2.5">Admin</span>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-sm text-zinc-300 hover:bg-white/5 hover:text-white"
          >
            <AdminIcon name="logout" />
            {signingOut ? "Keluar..." : "Keluar dari CMS"}
          </button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="sticky top-0 z-30 border-b border-white/10 bg-[#111216] lg:hidden">
          <div className="flex items-center justify-between px-5 py-3">
            <Link
              href="/admin/dashboard/events"
              className="flex items-center gap-2.5"
            >
              <LogoIcon width="26" height="26" fill="#f27b80" />
              <span className="text-sm font-semibold tracking-wide">
                ESCAPE CMS
              </span>
            </Link>
            <button
              type="button"
              aria-label="Keluar dari CMS"
              disabled={signingOut}
              onClick={signOut}
              className="cms-button cms-button-secondary"
            >
              <AdminIcon name="logout" />
            </button>
          </div>
          <nav
            aria-label="Navigasi CMS seluler"
            className="grid grid-cols-3 gap-2 px-3 pb-3"
          >
            {links()}
          </nav>
        </div>
        <div className="hidden min-h-20 items-center justify-between border-b border-white/10 px-8 lg:flex lg:px-10">
          <div className="cms-muted flex items-center gap-3 text-sm">
            <span>Workspace</span>
            <span className="text-zinc-600">/</span>
            <span className="text-zinc-200">{active.label}</span>
          </div>
          <Link
            href={active.preview}
            target="_blank"
            rel="noopener noreferrer"
            className="cms-button cms-button-secondary"
          >
            Lihat halaman
            <AdminIcon name="external" />
          </Link>
        </div>
        <main
          id="cms-content"
          tabIndex={-1}
          className="mx-auto max-w-7xl px-4 py-7 outline-none sm:px-7 sm:py-9 lg:px-10"
        >
          {error && (
            <div role="alert" className="cms-feedback mb-6">
              {error}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
