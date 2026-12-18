import { z } from "zod";

export const bannerInputSchema = z.object({
  foto_url: z.string().nullable().optional(),
  headline: z.string().nullable().optional(),
  deskripsi: z.string().nullable().optional(),
  teks_button: z.string().nullable().optional(),
  url_button: z.string().nullable().optional(),
});
export const updateBannerSchema = bannerInputSchema.extend({ id: z.number().int().positive() });

export const bannerSelect = {
  id: true,
  foto_url: true,
  headline: true,
  deskripsi: true,
  teks_button: true,
  url_button: true,
} as const;

export function bannerData(input: z.infer<typeof bannerInputSchema>) {
  return {
    foto_url: input.foto_url ?? null,
    headline: input.headline ?? null,
    deskripsi: input.deskripsi ?? null,
    teks_button: input.teks_button ?? null,
    url_button: input.url_button ?? null,
    updated_at: new Date(),
  };
}
