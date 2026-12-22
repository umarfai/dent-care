import { z } from "zod"

export const bookingStatuses = ["new", "confirmed", "done", "cancelled"] as const
export type BookingStatus = (typeof bookingStatuses)[number]

export const noteMaxLength = 1000

export const bookingFiltersSchema = z.object({
  status: z.union([z.literal(""), z.enum(bookingStatuses)]),
  from: z.union([z.literal(""), z.iso.date()]),
  to: z.union([z.literal(""), z.iso.date()]),
  phone: z.string().max(30),
  // Последняя показанная заявка: с неё продолжает «Показать ещё».
  before: z.object({ id: z.uuid(), createdAt: z.iso.datetime({ offset: true }) }).nullable(),
})

export const bookingUpdateSchema = z.object({
  id: z.uuid(),
  // null - поле не менялось.
  status: z.enum(bookingStatuses).nullable(),
  note: z
    .string()
    .max(noteMaxLength)
    .transform((value) => value.replace(/[^\P{C}\n]/gu, "").trim())
    .nullable(),
})

export type BookingFilters = z.input<typeof bookingFiltersSchema>
export type BookingUpdate = z.input<typeof bookingUpdateSchema>
