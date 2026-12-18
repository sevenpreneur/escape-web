"use client";
import { useState, useEffect, useRef } from "react";
import { ContentImage } from "../admin-ui";
import { uploadToStorage } from "@/lib/storage";
import {
  ModalLoadError,
  ModalWrapper,
  ModalFooter,
  Field,
  FileButton,
} from "./modal-ui";
import { useTRPCClient } from "@/trpc/client";

interface MerchandiseItem {
  id?: string;
  foto_url?: string | null;
  nama_produk?: string | null;
  kategori?: string | null;
  harga?: string | null;
  order_index?: number | null;
}

interface Props {
  itemId?: string;
  onClose: () => void;
  onSaved?: () => void;
}

const KATEGORI_OPTIONS = [
  "T-shirt",
  "Hoodie",
  "Outer",
  "Merchandise",
  "Tote Bag",
  "Sticker",
];

export default function MerchandiseModal({ itemId, onClose, onSaved }: Props) {
  const trpcClient = useTRPCClient();
  const [data, setData] = useState<MerchandiseItem>({});
  const [loading, setLoading] = useState(!!itemId);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    if (!itemId) return;
    trpcClient.read.merchandise
      .query({ id: itemId })
      .then((row) => {
        if (!row) throw new Error("Konten tidak ditemukan.");
        if (row) {
          setData(row);
          setPreview(row.foto_url || null);
        }
        setLoading(false);
      })
      .catch((error) => {
        setLoadError(error instanceof Error ? error.message : String(error));
        setLoading(false);
      });
  }, [itemId, trpcClient, loadAttempt]);

  useEffect(
    () => () => {
      if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const handleSave = async () => {
    if (saving || loadError) return;
    setSaveError(null);
    setSaving(true);
    try {
      let fotoUrl = data.foto_url;
      if (file) {
        const url = await uploadToStorage(file, "merch");
        if (!url)
          throw new Error("Gambar belum berhasil diunggah. Silakan coba lagi.");
        fotoUrl = url;
      }

      const payload = {
        foto_url: fotoUrl ?? null,
        nama_produk: data.nama_produk ?? null,
        kategori: data.kategori ?? null,
        harga: data.harga ?? null,
        order_index: data.order_index ?? 0,
      };
      if (itemId) {
        await trpcClient.update.merchandise.mutate({ ...payload, id: itemId });
      } else {
        await trpcClient.create.merchandise.mutate(payload);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof MerchandiseItem, value: string | number) =>
    setData((prev) => ({ ...prev, [field]: value }));

  return (
    <ModalWrapper
      title={itemId ? "Edit produk" : "Tambah produk"}
      onClose={onClose}
      busy={saving}
    >
      {loadError ? (
        <ModalLoadError
          message={loadError}
          onRetry={() => {
            setLoadError(null);
            setLoading(true);
            setLoadAttempt((value) => value + 1);
          }}
        />
      ) : loading ? (
        <div className="flex items-center justify-center py-20 cms-muted text-sm">
          Loading...
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <p className="cms-muted text-sm font-medium">Foto</p>
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
              <div className="w-32 sm:w-36 aspect-3/4 rounded-xl overflow-hidden bg-[#1a1a1a] border border-white/10 shrink-0 flex items-center justify-center">
                {preview ? (
                  <ContentImage src={preview} className="h-full w-full" />
                ) : (
                  <svg
                    width="28"
                    height="28"
                    fill="none"
                    stroke="#333"
                    strokeWidth="1.5"
                    viewBox="0 0 24 24"
                  >
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <FileButton onClick={() => fileRef.current?.click()} />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpg,image/jpeg,image/png"
                  className="hidden"
                  onChange={handleFile}
                />
                <p className="cms-muted text-xs">
                  Format: JPG, PNG. Maksimal 10 MB.
                </p>
                <p className="cms-muted text-xs">Recomended ratio 3:4</p>
              </div>
            </div>
          </div>

          <Field
            label="Nama Produk"
            value={data.nama_produk || ""}
            onChange={(v) => set("nama_produk", v)}
            placeholder="T-shirt Escape Vol.1"
          />

          <div className="flex flex-col gap-2">
            <label htmlFor="merch-category" className="cms-field-label">
              Kategori
            </label>
            <div className="relative">
              <select
                id="merch-category"
                value={data.kategori || ""}
                onChange={(e) => set("kategori", e.target.value)}
                className="cms-input !pr-10 appearance-none"
              >
                <option value="">Pilih Kategori</option>
                {KATEGORI_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
              <svg
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555] pointer-events-none"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>

          <Field
            label="Harga"
            value={data.harga || ""}
            onChange={(v) => set("harga", v)}
            placeholder="Rp 189.000 / Sold Out"
          />
        </div>
      )}
      {saveError && (
        <p
          role="alert"
          className="mt-5 rounded-lg border border-rose-400/30 bg-rose-400/10 p-3 text-sm text-rose-200"
        >
          {saveError}
        </p>
      )}
      <ModalFooter
        onClose={onClose}
        onSave={handleSave}
        saving={saving}
        disabled={loading || Boolean(loadError)}
      />
    </ModalWrapper>
  );
}
