import { z } from "zod";

export const playlistIdSchema = z.object({ id: z.string().uuid() });
export const playlistInputSchema = z.object({
  nama_playlist: z.string().nullable().optional(),
  youtube_playlist_id: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  duration: z.string().nullable().optional(),
  deskripsi: z.string().nullable().optional(),
  thumbnail_url: z.string().nullable().optional(),
  order_index: z.number().int().optional(),
});
export const updatePlaylistSchema = playlistInputSchema.extend({ id: z.string().uuid() });

export const playlistSelect = {
  id: true,
  nama_playlist: true,
  youtube_playlist_id: true,
  category: true,
  duration: true,
  deskripsi: true,
  thumbnail_url: true,
  order_index: true,
  is_active: true,
} as const;

export function playlistData(input: z.infer<typeof playlistInputSchema>) {
  return {
    nama_playlist: input.nama_playlist ?? null,
    youtube_playlist_id: input.youtube_playlist_id ?? null,
    category: input.category ?? null,
    duration: input.duration ?? null,
    deskripsi: input.deskripsi ?? null,
    thumbnail_url: input.thumbnail_url ?? null,
    order_index: input.order_index ?? 0,
    updated_at: new Date(),
  };
}
