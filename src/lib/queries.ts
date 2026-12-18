import { prisma } from './db';

export type EventType = 'offline' | 'online' | 'hybrid';
export type EventStatus = 'draft' | 'upcoming' | 'live' | 'ended' | 'cancelled';

export interface EventItem {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  type: EventType;
  status: EventStatus;
  description: string | null;
  poster_url: string | null;
  location: string | null;
  start_at: string;
  end_at: string | null;
  timezone: string;
  capacity: number | null;
  cta_url: string | null;
  is_featured: boolean;
}

export interface HeroEventWithEvent {
  id: number;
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
  event_title?: string | null;
  event_poster_url?: string | null;
  event_cta_url?: string | null;
}

export function serializeEvent(row: {
  id: string;
  slug: string;
  title: string;
  category: string | null;
  type: EventType;
  status: EventStatus;
  description: string | null;
  poster_url: string | null;
  location: string | null;
  start_at: Date;
  end_at: Date | null;
  timezone: string;
  capacity: number | null;
  cta_url: string | null;
  is_featured: boolean;
}): EventItem {
  return {
    ...row,
    start_at: row.start_at.toISOString(),
    end_at: row.end_at ? row.end_at.toISOString() : null,
  };
}

export async function getHeroEventData(pageContext: string): Promise<HeroEventWithEvent | null> {
  const row = await prisma.hero_event_data.findUnique({
    where: { page_context: pageContext },
    include: {
      event: {
        select: {
          title: true,
          poster_url: true,
          cta_url: true,
        },
      },
    },
  });
  if (!row) return null;

  const { event, ...hero } = row;
  return {
    ...hero,
    event_title: event?.title ?? null,
    event_poster_url: event?.poster_url ?? null,
    event_cta_url: event?.cta_url ?? null,
  };
}

export async function getFeaturedEvent(): Promise<EventItem | null> {
  const active = await prisma.events.findFirst({
    where: { status: { in: ['upcoming', 'live'] } },
    orderBy: [{ is_featured: 'desc' }, { start_at: 'asc' }],
  });
  if (active) return serializeEvent(active);

  const fallback = await prisma.events.findFirst({
    where: { status: { notIn: ['draft', 'cancelled'] } },
    orderBy: [{ is_featured: 'desc' }, { start_at: 'desc' }],
  });
  return fallback ? serializeEvent(fallback) : null;
}

export async function getPastEvents(): Promise<EventItem[]> {
  const rows = await prisma.events.findMany({
    where: { status: 'ended' },
    orderBy: { start_at: 'desc' },
  });
  return rows.map(serializeEvent);
}

export function getTimezoneAbbr(timezone: string): string {
  if (timezone === 'Asia/Jakarta') return 'WIB';
  if (timezone === 'Asia/Makassar') return 'WITA';
  if (timezone === 'Asia/Jayapura') return 'WIT';
  return timezone;
}

export function formatEventDate(startAt: string, timezone = 'Asia/Jakarta'): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: timezone,
  }).format(new Date(startAt));
}

export function formatEventShortDate(startAt: string, timezone = 'Asia/Jakarta'): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: timezone,
  }).format(new Date(startAt));
}

export function formatEventTimeRange(startAt: string, endAt?: string | null, timezone = 'Asia/Jakarta'): string {
  const fmt = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: timezone,
  });
  const start = fmt.format(new Date(startAt));
  const tz = getTimezoneAbbr(timezone);
  if (!endAt) return `${start} ${tz}`;
  const end = fmt.format(new Date(endAt));
  return `${start} - ${end} ${tz}`;
}

export interface MerchandiseItem {
  id?: string;
  foto_url?: string | null;
  nama_produk?: string | null;
  kategori?: string | null;
  harga?: string | null;
  order_index?: number | null;
}

export interface PlaylistItem {
  id?: string;
  thumbnail_url?: string | null;
  nama_playlist?: string | null;
  category?: string | null;
  duration?: string | null;
  deskripsi?: string | null;
  youtube_playlist_id?: string | null;
  order_index?: number | null;
}

export async function getMerchandiseItems(): Promise<MerchandiseItem[]> {
  return prisma.merchandise_items.findMany({
    where: { is_active: true },
    orderBy: { order_index: 'asc' },
  });
}

export async function getPlaylistItems(): Promise<PlaylistItem[]> {
  return prisma.playlist_items.findMany({
    where: { is_active: true },
    orderBy: { order_index: 'asc' },
  });
}

export async function getPromotionalBannerData() {
  return prisma.promotional_banner_data.findFirst({
    orderBy: { id: 'asc' },
  });
}
