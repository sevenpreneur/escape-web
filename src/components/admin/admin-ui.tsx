"use client";

import Image from "next/image";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type AdminIconName =
  | "event"
  | "bag"
  | "play"
  | "external"
  | "plus"
  | "search"
  | "image"
  | "edit"
  | "trash"
  | "logout"
  | "check"
  | "alert"
  | "refresh"
  | "arrow";

export function AdminIcon({
  name,
  className = "",
}: {
  name: AdminIconName;
  className?: string;
}) {
  const paths: Record<AdminIconName, ReactNode> = {
    event: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="3" />
        <path d="M16 3v4M8 3v4M3 11h18M8 15h3" />
      </>
    ),
    bag: (
      <>
        <path d="M5 7h14l1 14H4L5 7Z" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" />
      </>
    ),
    play: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="m10 9 5 3-5 3V9Z" />
      </>
    ),
    external: (
      <>
        <path d="M15 3h6v6M21 3l-9 9M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    image: (
      <>
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8" cy="8" r="1.5" />
        <path d="m21 15-6-6L3 21" />
      </>
    ),
    edit: (
      <>
        <path d="m15 5 4 4M4 20l4-1L20 7a2.8 2.8 0 0 0-4-4L4 15l-1 6Z" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    alert: (
      <>
        <path d="m10.3 4.1-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-2.9l-8-14a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M6 6a8 8 0 0 1 13 3M5 15a8 8 0 0 0 13 3" />
      </>
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  };
  return (
    <svg
      aria-hidden="true"
      className={`cms-icon ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}

export function AdminButton({
  children,
  variant = "secondary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
}) {
  return (
    <button
      type="button"
      className={`cms-button cms-button-${variant} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function PageHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="cms-eyebrow mb-2">Kelola konten</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="cms-muted mt-2 max-w-2xl text-sm leading-relaxed">
          {description}
        </p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function SectionHeading({
  title,
  description,
  count,
}: {
  title: string;
  description?: string;
  count?: number;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {count !== undefined && <span className="cms-badge">{count}</span>}
      {description && <p className="cms-muted w-full text-sm">{description}</p>}
    </div>
  );
}

export function QueryFeedback({
  pending,
  error,
  onRetry,
}: {
  pending: boolean;
  error?: { message: string } | null;
  onRetry: () => void;
}) {
  if (error)
    return (
      <div className="cms-feedback" role="alert">
        <AdminIcon name="alert" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">Konten belum berhasil dimuat</p>
          <p className="cms-muted mt-1 text-sm">{error.message}</p>
        </div>
        <AdminButton onClick={onRetry}>
          <AdminIcon name="refresh" />
          Coba lagi
        </AdminButton>
      </div>
    );
  if (pending)
    return (
      <div
        className="cms-card space-y-4 p-6"
        role="status"
        aria-label="Memuat konten"
      >
        <span className="cms-muted text-sm">Memuat konten…</span>
        {[1, 2, 3].map((i) => (
          <div key={i} className="cms-skeleton h-12 rounded-lg" />
        ))}
      </div>
    );
  return null;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="cms-card flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div className="cms-muted rounded-2xl border border-white/10 p-4">
        <AdminIcon name="image" />
      </div>
      <h3 className="mt-2 text-base font-semibold">{title}</h3>
      <p className="cms-muted max-w-sm text-sm leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ContentImage({
  src,
  alt = "",
  className = "",
}: {
  src?: string | null;
  alt?: string;
  className?: string;
}) {
  return (
    <div className={`cms-image relative overflow-hidden ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          sizes="(max-width: 640px) 50vw, 240px"
          className="object-cover"
        />
      ) : (
        <div className="cms-muted flex h-full w-full items-center justify-center">
          <AdminIcon name="image" />
        </div>
      )}
    </div>
  );
}

export function RowActions({
  name,
  onEdit,
  onDelete,
  deleting,
}: {
  name: string;
  onEdit: () => void;
  onDelete: () => void;
  deleting?: boolean;
}) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <AdminButton onClick={onEdit} aria-label={`Edit ${name}`}>
        <AdminIcon name="edit" />
        <span>Edit</span>
      </AdminButton>
      <AdminButton
        variant="danger"
        onClick={onDelete}
        disabled={deleting}
        aria-label={`Hapus ${name}`}
        title={`Hapus ${name}`}
      >
        <AdminIcon name="trash" />
      </AdminButton>
    </div>
  );
}

export const EVENT_STATUSES = {
  draft: "Draft",
  upcoming: "Akan datang",
  live: "Berlangsung",
  ended: "Selesai",
  cancelled: "Dibatalkan",
} as const;

export function EventStatusBadge({
  status,
}: {
  status: keyof typeof EVENT_STATUSES;
}) {
  return (
    <span className={`cms-badge cms-status-${status}`}>
      {EVENT_STATUSES[status]}
    </span>
  );
}
