import { z } from "zod";

export const eventIdSchema = z.object({ id: z.string().uuid() });

const eventFieldsSchema = z.object({
  title: z.string().trim().min(1),
  category: z.string().nullable().optional(),
  type: z.enum(["offline", "online", "hybrid"]),
  status: z.enum(["draft", "upcoming", "live", "ended", "cancelled"]),
  description: z.string().nullable().optional(),
  poster_url: z.string().nullable().optional(),
  location: z.string().nullable().optional(),
  start_at: z.string().datetime({ offset: true }),
  end_at: z.string().datetime({ offset: true }).nullable().optional(),
  timezone: z.string().optional(),
  capacity: z.number().int().positive().nullable().optional(),
  cta_url: z.string().nullable().optional(),
  is_featured: z.boolean().optional(),
});

const validTimeRange = (input: z.infer<typeof eventFieldsSchema>) =>
  !input.end_at || new Date(input.end_at) >= new Date(input.start_at);
const timeRangeError = {
  message: "End time must be after start time.",
  path: ["end_at"],
};

export const createEventSchema = eventFieldsSchema.refine(
  validTimeRange,
  timeRangeError,
);
export const updateEventSchema = eventFieldsSchema
  .extend({ id: z.string().uuid() })
  .refine(validTimeRange, timeRangeError);

export function eventSlugBase(title: string): string {
  return (
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "event"
  );
}

export function eventData(input: z.infer<typeof createEventSchema>) {
  return {
    title: input.title,
    category: input.category || null,
    type: input.type,
    status: input.status,
    description: input.description || null,
    poster_url: input.poster_url || null,
    location: input.location || null,
    start_at: new Date(input.start_at),
    end_at: input.end_at ? new Date(input.end_at) : null,
    timezone: input.timezone?.trim() || "Asia/Jakarta",
    capacity: input.capacity ?? null,
    cta_url: input.cta_url || null,
    is_featured: Boolean(input.is_featured),
    updated_at: new Date(),
  };
}
