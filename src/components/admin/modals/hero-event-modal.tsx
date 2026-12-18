"use client";
import { useState, useEffect, useRef } from "react";
import {
  ModalLoadError,
  ModalWrapper,
  ModalFooter,
  Section,
  Field,
  ImageThumb,
  FileButton,
} from "./modal-ui";
import { uploadToStorage } from "@/lib/storage";
import { useTRPCClient } from "@/trpc/client";
import type { RouterOutputs } from "@/trpc/routers/_app";

type EventOption = RouterOutputs["list"]["events"][number];

interface HeroEventData {
  id?: number;
  page_context: string;
  event_id?: string | null;
  background_photo_url?: string | null;
  teks_logo?: string | null;
  teks_judul?: string | null;
  png_image_url?: string | null;
  teks_detail?: string | null;
  button1_text?: string | null;
  button1_url?: string | null;
  button2_text?: string | null;
  button2_url?: string | null;
}

interface Props {
  pageContext: string;
  title: string;
  onClose: () => void;
  onSaved?: () => void;
}

export default function HeroEventModal({
  pageContext,
  title,
  onClose,
  onSaved,
}: Props) {
  const trpcClient = useTRPCClient();
  const [data, setData] = useState<HeroEventData>({
    page_context: pageContext,
  });
  const [events, setEvents] = useState<EventOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [bgPreview, setBgPreview] = useState<string | null>(null);
  const [pngPreview, setPngPreview] = useState<string | null>(null);
  const bgFileRef = useRef<HTMLInputElement>(null);
  const pngFileRef = useRef<HTMLInputElement>(null);
  const [bgFile, setBgFile] = useState<File | null>(null);
  const [pngFile, setPngFile] = useState<File | null>(null);

  useEffect(() => {
    async function load() {
      const [row, eventList] = await Promise.all([
        trpcClient.read.hero.query({ pageContext }),
        trpcClient.list.events.query(),
      ]);
      setEvents(eventList);
      if (row) {
        setData(row);
        setBgPreview(row.background_photo_url || null);
        setPngPreview(row.png_image_url || null);
      }
      setLoading(false);
    }
    load().catch((error) => {
      setLoadError(error instanceof Error ? error.message : String(error));
      setLoading(false);
    });
  }, [pageContext, trpcClient, loadAttempt]);

  useEffect(
    () => () => {
      if (bgPreview?.startsWith("blob:")) URL.revokeObjectURL(bgPreview);
    },
    [bgPreview],
  );
  useEffect(
    () => () => {
      if (pngPreview?.startsWith("blob:")) URL.revokeObjectURL(pngPreview);
    },
    [pngPreview],
  );

  const handleBgFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBgFile(file);
    setBgPreview(URL.createObjectURL(file));
  };

  const handlePngFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPngFile(file);
    setPngPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (saving || loadError) return;
    setSaveError(null);
    setSaving(true);
    try {
      let bgUrl = data.background_photo_url;
      let pngUrl = data.png_image_url;

      if (bgFile) {
        const url = await uploadToStorage(bgFile, "hero");
        if (!url)
          throw new Error("Gambar belum berhasil diunggah. Silakan coba lagi.");
        bgUrl = url;
      }
      if (pngFile) {
        const url = await uploadToStorage(pngFile, "hero");
        if (!url)
          throw new Error("Gambar belum berhasil diunggah. Silakan coba lagi.");
        pngUrl = url;
      }

      const payload: HeroEventData = {
        ...data,
        background_photo_url: bgUrl,
        png_image_url: pngUrl,
      };

      if (data.id) {
        await trpcClient.update.hero.mutate(payload);
      } else {
        await trpcClient.create.hero.mutate(payload);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const set = (field: keyof HeroEventData, value: string) =>
    setData((prev) => ({ ...prev, [field]: value }));

  return (
    <ModalWrapper title={title} onClose={onClose} busy={saving}>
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
        <div className="flex flex-col gap-6 md:gap-8">
          {/* Linked Event (FK to events) */}
          <div className="flex flex-col gap-2">
            <label htmlFor="hero-linked-event" className="cms-field-label">
              Hubungkan ke event (opsional)
            </label>
            <select
              id="hero-linked-event"
              value={data.event_id || ""}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  event_id: e.target.value || null,
                }))
              }
              className="cms-input"
            >
              <option value="">— Tidak terhubung ke event —</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.title} ({ev.status})
                </option>
              ))}
            </select>
            <p className="cms-muted text-xs">
              Poster &amp; tombol CTA event akan dipakai sebagai fallback jika
              field hero kosong.
            </p>
          </div>

          {/* Background Photo */}
          <Section label="Gambar latar">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
              <ImageThumb src={bgPreview} ratio="aspect-video" />
              <div className="flex flex-col gap-2">
                <FileButton onClick={() => bgFileRef.current?.click()} />
                <input
                  ref={bgFileRef}
                  type="file"
                  accept="image/jpg,image/jpeg,image/png"
                  className="hidden"
                  onChange={handleBgFile}
                />
                <p className="cms-muted text-xs">
                  Format: JPG, PNG. Maksimal 10 MB.
                </p>
                <p className="cms-muted text-xs">1440x900</p>
              </div>
            </div>
          </Section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Teks logo"
              value={data.teks_logo || ""}
              onChange={(v) => set("teks_logo", v)}
            />
            <Field
              label="Judul hero"
              value={data.teks_judul || ""}
              onChange={(v) => set("teks_judul", v)}
            />
          </div>

          {/* PNG Image */}
          <Section label="Gambar transparan (opsional)">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
              <ImageThumb src={pngPreview} ratio="aspect-video" />
              <div className="flex flex-col gap-2">
                <FileButton onClick={() => pngFileRef.current?.click()} />
                <input
                  ref={pngFileRef}
                  type="file"
                  accept="image/png,image/jpg,image/jpeg"
                  className="hidden"
                  onChange={handlePngFile}
                />
                <p className="cms-muted text-xs">
                  Format: JPG, PNG. Maksimal 10 MB.
                </p>
                <p className="cms-muted text-xs">Recomended ratio 1:3</p>
              </div>
            </div>
          </Section>

          <Field
            label="Detail singkat"
            value={data.teks_detail || ""}
            onChange={(v) => set("teks_detail", v)}
            placeholder="MINGGU 3 MEI 2025 | BALAI MANUNGGAL"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Teks tombol utama"
              value={data.button1_text || ""}
              onChange={(v) => set("button1_text", v)}
              placeholder="Buy Ticket"
              icon="link"
            />
            <Field
              label="Teks tombol kedua"
              value={data.button2_text || ""}
              onChange={(v) => set("button2_text", v)}
              placeholder="Check Details"
              icon="info"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field
              label="Tautan tombol utama"
              value={data.button1_url || ""}
              onChange={(v) => set("button1_url", v)}
              placeholder="https://"
              icon="link"
            />
            <Field
              label="Tautan tombol kedua"
              value={data.button2_url || ""}
              onChange={(v) => set("button2_url", v)}
              placeholder="https://"
              icon="link"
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
