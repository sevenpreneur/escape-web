"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { AdminButton, AdminIcon, ContentImage } from "../admin-ui";

export function ModalWrapper({
  title,
  onClose,
  children,
  busy = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  useEffect(() => {
    const element = dialog.current;
    const previousOverflow = document.body.style.overflow;
    element?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      element?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="cms-modal"
      aria-labelledby={headingId}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
        <div>
          <p className="cms-eyebrow mb-1">Escape CMS</p>
          <h2 id={headingId} className="text-lg font-semibold leading-relaxed">
            {title}
          </h2>
        </div>
        <AdminButton
          onClick={onClose}
          aria-label="Tutup formulir"
          disabled={busy}
        >
          <span aria-hidden="true" className="text-xl leading-none">
            ×
          </span>
        </AdminButton>
      </div>
      <div className="cms-modal-content">{children}</div>
    </dialog>
  );
}

export function ModalFooter({
  onClose,
  onSave,
  saving,
  disabled,
}: {
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="mt-7 flex flex-col-reverse justify-between gap-3 border-t border-white/10 pt-5 sm:flex-row">
      <AdminButton onClick={onClose} disabled={saving}>
        Batal
      </AdminButton>
      <AdminButton
        variant="primary"
        onClick={onSave}
        disabled={saving || disabled}
      >
        <AdminIcon name="check" />
        {saving ? "Menyimpan…" : "Simpan perubahan"}
      </AdminButton>
    </div>
  );
}

export function ModalLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="cms-feedback" role="alert">
      <div className="min-w-0 flex-1">
        <p className="font-medium">Formulir belum berhasil dimuat</p>
        <p className="cms-muted mt-2 text-sm">{message}</p>
      </div>
      <AdminButton onClick={onRetry}>
        <AdminIcon name="refresh" />
        Coba lagi
      </AdminButton>
    </div>
  );
}

export function Section({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <section className="cms-form-section space-y-4">
      <h3 className="text-sm font-semibold">{label}</h3>
      {children}
    </section>
  );
}

export function Field({
  label,
  value,
  onChange,
  placeholder,
  icon,
  type = "text",
  multiline,
  hint,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: string;
  type?: string;
  multiline?: boolean;
  hint?: string;
  error?: string;
}) {
  const id = useId();
  const props = {
    id,
    value,
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => onChange(event.target.value),
    placeholder,
    required: label.includes("*"),
    "aria-invalid": Boolean(error),
    "aria-describedby": error || hint ? `${id}-help` : undefined,
    className: `cms-input ${icon ? "!pl-10" : ""}`,
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="cms-field-label">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="cms-muted pointer-events-none absolute left-3 top-3.5">
            <AdminIcon name={icon === "link" ? "external" : "alert"} />
          </span>
        )}
        {multiline ? (
          <textarea
            {...props}
            rows={3}
            className={`${props.className} resize-y`}
          />
        ) : (
          <input type={type} {...props} />
        )}
      </div>
      {(error || hint) && (
        <p
          id={`${id}-help`}
          className={error ? "text-xs text-rose-300" : "cms-muted text-xs"}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function ImageThumb({
  src,
  ratio = "aspect-square",
}: {
  src: string | null;
  ratio?: string;
}) {
  return (
    <ContentImage src={src} className={`w-32 shrink-0 rounded-xl ${ratio}`} />
  );
}

export function FileButton({ onClick }: { onClick: () => void }) {
  return (
    <AdminButton onClick={onClick}>
      <AdminIcon name="image" />
      Pilih gambar
    </AdminButton>
  );
}
