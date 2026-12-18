import { z } from "zod";

export const heroContextSchema = z.object({ pageContext: z.string().min(1) });
export const heroInputSchema = z.object({
  page_context: z.string().min(1),
  event_id: z.string().uuid().nullable().optional(),
  background_photo_url: z.string().nullable().optional(),
  teks_logo: z.string().nullable().optional(),
  teks_judul: z.string().nullable().optional(),
  png_image_url: z.string().nullable().optional(),
  teks_detail: z.string().nullable().optional(),
  button1_text: z.string().nullable().optional(),
  button1_url: z.string().nullable().optional(),
  button2_text: z.string().nullable().optional(),
  button2_url: z.string().nullable().optional(),
});

export const heroSelect = {
  id: true,
  page_context: true,
  event_id: true,
  background_photo_url: true,
  teks_logo: true,
  teks_judul: true,
  png_image_url: true,
  teks_detail: true,
  button1_text: true,
  button1_url: true,
  button2_text: true,
  button2_url: true,
} as const;

export function heroData(input: z.infer<typeof heroInputSchema>) {
  return {
    event_id: input.event_id || null,
    background_photo_url: input.background_photo_url ?? null,
    teks_logo: input.teks_logo ?? null,
    teks_judul: input.teks_judul ?? null,
    png_image_url: input.png_image_url ?? null,
    teks_detail: input.teks_detail ?? null,
    button1_text: input.button1_text ?? null,
    button1_url: input.button1_url ?? null,
    button2_text: input.button2_text ?? null,
    button2_url: input.button2_url ?? null,
    updated_at: new Date(),
  };
}
