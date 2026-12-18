"use client";
import { useState, useEffect, useRef } from 'react';
import { uploadToStorage } from '@/lib/storage';
import { ModalWrapper, ModalFooter, Field, FileButton } from './hero-event-modal';
import { useTRPCClient } from '@/trpc/client';
import type { EventStatus, EventType } from '@/lib/queries';

interface EventFormState {
  slug: string;
  title: string;
  category: string;
  type: EventType;
  status: EventStatus;
  description: string;
  poster_url: string;
  location: string;
  start_local: string;
  end_local: string;
  timezone: string;
  capacity: string;
  cta_url: string;
  is_featured: boolean;
}

const DEFAULT_FORM: EventFormState = {
  slug: '',
  title: '',
  category: 'Offline Podcast',
  type: 'offline',
  status: 'upcoming',
  description: '',
  poster_url: '',
  location: '',
  start_local: '',
  end_local: '',
  timezone: 'Asia/Jakarta',
  capacity: '',
  cta_url: '',
  is_featured: false,
};

const TZ_OFFSETS: Record<string, string> = {
  'Asia/Jakarta': '+07:00',
  'Asia/Makassar': '+08:00',
  'Asia/Jayapura': '+09:00',
};

function isoToLocalInput(iso: string | null | undefined, timezone: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const hour = map.hour === '24' ? '00' : map.hour;
  return `${map.year}-${map.month}-${map.day}T${hour}:${map.minute}`;
}

function localInputToIso(localValue: string, timezone: string): string {
  const offset = TZ_OFFSETS[timezone] || '+07:00';
  return `${localValue}:00${offset}`;
}

interface Props {
  itemId?: string;
  onClose: () => void;
  onSaved?: () => void;
}

export default function EventDetailModal({ itemId, onClose, onSaved }: Props) {
  const trpcClient = useTRPCClient();
  const [form, setForm] = useState<EventFormState>(DEFAULT_FORM);
  const [loading, setLoading] = useState(Boolean(itemId));
  const [saving, setSaving] = useState(false);
  const [posterPreview, setPosterPreview] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);

  useEffect(() => {
    if (!itemId) return;
    async function load() {
      const row = await trpcClient.read.event.query({ id: itemId! });
      if (row) {
        const tz = row.timezone || 'Asia/Jakarta';
        setForm({
          slug: row.slug || '',
          title: row.title || '',
          category: row.category || '',
          type: row.type || 'offline',
          status: row.status || 'upcoming',
          description: row.description || '',
          poster_url: row.poster_url || '',
          location: row.location || '',
          start_local: isoToLocalInput(row.start_at, tz),
          end_local: isoToLocalInput(row.end_at, tz),
          timezone: tz,
          capacity: row.capacity ? String(row.capacity) : '',
          cta_url: row.cta_url || '',
          is_featured: Boolean(row.is_featured),
        });
        setPosterPreview(row.poster_url || null);
      }
      setLoading(false);
    }
    load();
  }, [itemId, trpcClient]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    if (!form.title.trim()) {
      alert('Judul event wajib diisi.');
      return;
    }
    if (!form.start_local) {
      alert('Waktu mulai event wajib diisi.');
      return;
    }

    setSaving(true);
    let posterUrl = form.poster_url;

    if (posterFile) {
      const url = await uploadToStorage(posterFile, 'events');
      if (url) posterUrl = url;
    }

    const parsedCapacity = form.capacity.trim() ? Number.parseInt(form.capacity.trim(), 10) : null;

    try {
      const payload = {
        slug: form.slug || undefined,
        title: form.title.trim(),
        category: form.category.trim() || null,
        type: form.type,
        status: form.status,
        description: form.description.trim() || null,
        poster_url: posterUrl || null,
        location: form.location.trim() || null,
        start_at: localInputToIso(form.start_local, form.timezone),
        end_at: form.end_local ? localInputToIso(form.end_local, form.timezone) : null,
        timezone: form.timezone,
        capacity: parsedCapacity && !Number.isNaN(parsedCapacity) ? parsedCapacity : null,
        cta_url: form.cta_url.trim() || null,
        is_featured: form.is_featured,
      };
      if (itemId) {
        await trpcClient.update.event.mutate({ ...payload, id: itemId });
      } else {
        await trpcClient.create.event.mutate(payload);
      }
      onSaved?.();
      onClose();
    } catch (err) {
      alert('Error saving: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSaving(false);
    }
  };

  const set = <K extends keyof EventFormState>(field: K, value: EventFormState[K]) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const selectCls =
    'w-full bg-[#1a1a1a] border border-white/10 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-white/25 transition-colors';

  return (
    <ModalWrapper title={itemId ? 'Edit Event' : 'Tambah Event'} onClose={onClose}>
      {loading ? (
        <div className="flex items-center justify-center py-20 text-[#666] text-sm">Loading...</div>
      ) : (
        <div className="flex flex-col gap-6 md:gap-7">
          {/* Poster */}
          <div className="flex flex-col gap-3">
            <p className="text-[#999] text-xs font-semibold tracking-wider uppercase">POSTER EVENT</p>
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-5">
              <div className="w-full sm:w-40 aspect-square rounded-xl overflow-hidden bg-[#1a1a1a] border border-white/10 shrink-0">
                {posterPreview ? (
                  <img src={posterPreview} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#333]">
                    <svg width="28" height="28" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <polyline points="21 15 16 10 5 21" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <FileButton onClick={() => fileRef.current?.click()} />
                <input ref={fileRef} type="file" accept="image/jpg,image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
                <p className="text-[#666] text-xs">Format: JPG, PNG, WebP. Max 10MB.</p>
                <p className="text-[#666] text-xs">Recommended ratio 1:1 atau 4:3</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="JUDUL EVENT *" value={form.title} onChange={v => set('title', v)} placeholder="ESCAPE GOES TO: MAKASSAR" />
            <Field label="SLUG (AUTO JIKA KOSONG)" value={form.slug} onChange={v => set('slug', v)} placeholder="escape-goes-to-makassar-2026" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="KATEGORI" value={form.category} onChange={v => set('category', v)} placeholder="Offline Podcast" />
            <div className="flex flex-col gap-2">
              <label className="text-[#999] text-xs font-semibold tracking-wider uppercase">TIPE</label>
              <select value={form.type} onChange={e => set('type', e.target.value as EventType)} className={selectCls}>
                <option value="offline">Offline</option>
                <option value="online">Online</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-[#999] text-xs font-semibold tracking-wider uppercase">STATUS</label>
              <select value={form.status} onChange={e => set('status', e.target.value as EventStatus)} className={selectCls}>
                <option value="draft">Draft</option>
                <option value="upcoming">Upcoming</option>
                <option value="live">Live</option>
                <option value="ended">Ended (Past Event)</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <Field label="DESKRIPSI" value={form.description} onChange={v => set('description', v)} multiline placeholder="Deskripsi singkat event..." />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="LOKASI" value={form.location} onChange={v => set('location', v)} placeholder="Balai Manunggal" />
            <Field label="KAPASITAS (ANGKA)" value={form.capacity} onChange={v => set('capacity', v)} type="number" placeholder="1000" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="MULAI *" value={form.start_local} onChange={v => set('start_local', v)} type="datetime-local" />
            <Field label="SELESAI (OPTIONAL)" value={form.end_local} onChange={v => set('end_local', v)} type="datetime-local" />
            <div className="flex flex-col gap-2">
              <label className="text-[#999] text-xs font-semibold tracking-wider uppercase">TIMEZONE</label>
              <select value={form.timezone} onChange={e => set('timezone', e.target.value)} className={selectCls}>
                <option value="Asia/Jakarta">WIB (Asia/Jakarta)</option>
                <option value="Asia/Makassar">WITA (Asia/Makassar)</option>
                <option value="Asia/Jayapura">WIT (Asia/Jayapura)</option>
              </select>
            </div>
          </div>

          <Field label="URL TIKET (BUY TICKET)" value={form.cta_url} onChange={v => set('cta_url', v)} placeholder="https://" icon="link" />

          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={form.is_featured}
              onChange={e => set('is_featured', e.target.checked)}
              className="w-4 h-4 accent-[#DA393C] rounded"
            />
            <span className="text-sm text-white">
              Jadikan <span className="font-semibold">Featured Event</span> (tampil di Event Detail Section homepage &amp; /offline)
            </span>
          </label>
        </div>
      )}
      <ModalFooter onClose={onClose} onSave={handleSave} saving={saving} disabled={loading} />
    </ModalWrapper>
  );
}
