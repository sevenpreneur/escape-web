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

interface PlaylistItem {
  id?: string;
  nama_playlist?: string | null;
  youtube_playlist_id?: string | null;
  category?: string | null;
  duration?: string | null;
  deskripsi?: string | null;
  thumbnail_url?: string | null;
  order_index?: number | null;
}

interface Props {
  itemId?: string;
  onClose: () => void;
  onSaved?: () => void;
}

export default function PlaylistModal({ itemId, onClose, onSaved }: Props) {
  const trpcClient = useTRPCClient();
  const [data, setData] = useState<PlaylistItem>({});
  const [loading, setLoading] = useState(!!itemId);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [thumbPreview, setThumbPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);

  useEffect(() => {
    if (!itemId) return;
    trpcClient.read.playlist
      .query({ id: itemId })
      .then((row) => {
        if (!row) throw new Error("Konten tidak ditemukan.");
        if (row) {
          setData(row);
          setThumbPreview(row.thumbnail_url || null);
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
      if (thumbPreview?.startsWith("blob:")) URL.revokeObjectURL(thumbPreview);
    },
    [thumbPreview],
  );

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setThumbFile(f);
    setThumbPreview(URL.createObjectURL(f));
  };

  const handleSave = async () => {
    if (saving || loadError) return;
    setSaveError(null);
    setSaving(true);
    try {
      let thumbUrl = data.thumbnail_url;
      if (thumbFile) {
        const url = await uploadToStorage(thumbFile, "playlist");
        if (!url)
          throw new Error("Gambar belum berhasil diunggah. Silakan coba lagi.");
        thumbUrl = url;
      }

      const payload = {
        nama_playlist: data.nama_playlist ?? null,
        youtube_playlist_id: data.youtube_playlist_id ?? null,
        category: data.category ?? null,
        duration: data.duration ?? null,
        deskripsi: data.deskripsi ?? null,
        thumbnail_url: thumbUrl ?? null,
        order_index: data.order_index ?? 0,
      };
      if (itemId) {
        await trpcClient.update.playlist.mutate({ ...payload, id: itemId });
      } else {
        await trpcClient.create.playlist.mutate(payload);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof PlaylistItem, value: string | number) =>
    setData((prev) => ({ ...prev, [field]: value }));

  return (
    <ModalWrapper
      title={itemId ? "Edit playlist" : "Tambah playlist"}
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
          {/* Row 1: Nama & Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Nama playlist / episode"
              value={data.nama_playlist || ""}
              onChange={(value) => set("nama_playlist", value)}
              placeholder="Escape Season 2"
            />
            <Field
              label="ID atau tautan playlist YouTube"
              value={data.youtube_playlist_id || ""}
              onChange={(value) => set("youtube_playlist_id", value)}
              placeholder="PLabc123 atau https://youtube.com/playlist…"
            />
          </div>

          {/* Row 2: Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Kategori"
              value={data.category || ""}
              onChange={(value) => set("category", value)}
              placeholder="Online Podcast"
            />
            <Field
              label="Durasi"
              value={data.duration || ""}
              onChange={(value) => set("duration", value)}
              placeholder="Contoh: 90 menit"
            />
          </div>

          <Field
            label="Deskripsi"
            value={data.deskripsi || ""}
            onChange={(value) => set("deskripsi", value)}
            multiline
            placeholder="Ceritakan isi playlist ini…"
          />

          {/* Thumbnail */}
          <div className="flex flex-col gap-3">
            <p className="cms-muted text-sm font-medium">PILIH THUMBNAIL</p>
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
              <div className="w-32 sm:w-36 aspect-square rounded-xl overflow-hidden bg-[#1a1a1a] border border-white/10 shrink-0 flex items-center justify-center">
                {thumbPreview ? (
                  <ContentImage src={thumbPreview} className="h-full w-full" />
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
                  Recommended size: 1280x720px. Support formats: .jpg, .png.
                  Maksimal 10 MB.
                </p>
              </div>
            </div>
          </div>

          {/* Order */}
          <div className="flex flex-col gap-2">
            <label htmlFor="playlist-order" className="cms-field-label">
              Urutan tampil
            </label>
            <input
              id="playlist-order"
              type="number"
              min="0"
              value={data.order_index ?? 0}
              onChange={(e) =>
                set("order_index", parseInt(e.target.value) || 0)
              }
              className="cms-input !w-32"
            />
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
