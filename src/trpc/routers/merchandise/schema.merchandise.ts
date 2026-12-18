import { z } from "zod";

export const merchandiseIdSchema = z.object({ id: z.string().uuid() });
export const merchandiseInputSchema = z.object({
  foto_url: z.string().nullable().optional(),
  nama_produk: z.string().nullable().optional(),
  kategori: z.string().nullable().optional(),
  harga: z.string().nullable().optional(),
  order_index: z.number().int().optional(),
});
export const updateMerchandiseSchema = merchandiseInputSchema.extend({ id: z.string().uuid() });

export const merchandiseSelect = {
  id: true,
  foto_url: true,
  nama_produk: true,
  kategori: true,
  harga: true,
  order_index: true,
  is_active: true,
} as const;

export function merchandiseData(input: z.infer<typeof merchandiseInputSchema>) {
  return {
    foto_url: input.foto_url ?? null,
    nama_produk: input.nama_produk ?? null,
    kategori: input.kategori ?? null,
    harga: input.harga ?? null,
    order_index: input.order_index ?? 0,
    updated_at: new Date(),
  };
}
