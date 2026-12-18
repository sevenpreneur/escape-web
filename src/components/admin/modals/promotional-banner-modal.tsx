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

interface BannerData {
  id?: number;
  foto_url?: string | null;
  headline?: string | null;
  deskripsi?: string | null;
  teks_button?: string | null;
  url_button?: string | null;
}

interface Props {
  onClose: () => void;
  onSaved?: () => void;
}

export default function PromotionalBannerModal({ onClose, onSaved }: Props) {
  const trpcClient = useTRPCClient();
  const [data, setData] = useState<BannerData>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [preview, setPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => {
    trpcClient.read.bannerAdmin
      .query()
      .then((row) => {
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
  }, [trpcClient, loadAttempt]);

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
        const url = await uploadToStorage(file, "banner");
        if (!url)
          throw new Error("Gambar belum berhasil diunggah. Silakan coba lagi.");
        fotoUrl = url;
      }

      const payload = {
        foto_url: fotoUrl ?? null,
        headline: data.headline ?? null,
        deskripsi: data.deskripsi ?? null,
        teks_button: data.teks_button ?? null,
        url_button: data.url_button ?? null,
      };
      if (data.id) {
        await trpcClient.update.banner.mutate({ ...payload, id: data.id });
      } else {
        await trpcClient.create.banner.mutate(payload);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof BannerData, value: string) =>
    setData((prev) => ({ ...prev, [field]: value }));

  return (
    <ModalWrapper title="Edit banner Spotify" onClose={onClose} busy={saving}>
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
          {/* Foto */}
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
            label="Headline"
            value={data.headline || ""}
            onChange={(v) => set("headline", v)}
            placeholder="ESCAPE SEKARANG TERSEDIA DI SPOTIFY!"
          />
          <Field
            label="Deskripsi"
            value={data.deskripsi || ""}
            onChange={(v) => set("deskripsi", v)}
            multiline
            placeholder="Deskripsi banner..."
          />

          <div className="flex flex-col gap-2">
            <label className="cms-muted text-sm font-medium">TEKS BUTTON</label>
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#444]"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"
                  strokeLinecap="round"
                />
                <path
                  d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                value={data.teks_button || ""}
                onChange={(e) => set("teks_button", e.target.value)}
                placeholder="Dengarkan Sekarang!"
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg pl-9 pr-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-white/25"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="cms-muted text-sm font-medium">URL BUTTON</label>
            <div className="relative">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#444]"
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"
                  strokeLinecap="round"
                />
                <path
                  d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                value={data.url_button || ""}
                onChange={(e) => set("url_button", e.target.value)}
                placeholder="https://"
                className="w-full bg-[#1a1a1a] border border-white/10 rounded-lg pl-9 pr-4 py-3 text-white text-sm placeholder-[#444] focus:outline-none focus:border-white/25"
              />
            </div>
          </div>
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
