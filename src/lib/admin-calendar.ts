import "server-only"

import { z } from "zod"

import type { AdminSession } from "./admin-auth"
import type { BookingStatus } from "./admin-validation"
import type { CalendarData } from "./calendar"
import { loadCalendarData } from "./calendar-data"
import { slugSchema, timeSchema } from "./content-schema"
import { contactSchema } from "./validation"

type Supabase = AdminSession["supabase"]

export type Appointment = {
  id: string
  name: string
  phone: string
  service: string | null
  doctor: string
  starts_at: string
  ends_at: string
  status: BookingStatus
  note: string
  // Пусто, если не указан: пол спрашивает только администратор.
  gender: "m" | "f" | null
  created_at: string
}
export type CalendarPage = { appointments: Appointment[]; data: CalendarData }

// Записи и расписание за период, обе даты включительно. Отменённые записи время не занимают, их не показываем.
export const loadAdminCalendar = async (
  supabase: Supabase,
  doctors: string[],
  from: string,
  to: string
): Promise<CalendarPage> => {
  const [data, { data: appointments, error }] = await Promise.all([
    loadCalendarData(supabase, doctors, from, to),
    supabase
      .from("bookings")
      .select("id, name, phone, service, doctor, starts_at, ends_at, status, note, gender, created_at")
      .neq("status", "cancelled")
      .gte("starts_at", `${from}T00:00:00+05:00`)
      .lte("starts_at", `${to}T23:59:59+05:00`)
      .order("starts_at"),
  ])
  if (error) throw new Error(`Записи не загружены, код ошибки: ${error.code || "нет"}`)
  return { appointments: appointments as Appointment[], data }
}

export const rangeSchema = z.object({
  doctors: z.array(slugSchema).max(100),
  from: z.iso.date(),
  to: z.iso.date(),
})

export const manualBookingSchema = contactSchema.extend({
  service: z.union([z.literal(""), slugSchema]),
  doctor: slugSchema,
  date: z.iso.date(),
  time: timeSchema,
  minutes: z.number().int().min(5).max(480),
  gender: z.enum(["", "m", "f"]),
  note: z
    .string()
    .max(1000)
    .transform((value) => value.replace(/[^\P{C}\n]/gu, "").trim()),
})

const daySchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    opens: timeSchema,
    closes: timeSchema,
    break_starts: timeSchema.nullable(),
    break_ends: timeSchema.nullable(),
  })
  .refine(({ opens, closes, break_starts: from, break_ends: to }) =>
    from === null || to === null
      ? from === to && opens < closes
      : opens < from && from < to && to < closes
  )

export const doctorHoursSchema = z.object({
  doctor: slugSchema,
  days: z
    .array(daySchema)
    .max(7)
    .refine((days) => new Set(days.map(({ weekday }) => weekday)).size === days.length),
})

export const dayOffSchema = z
  .object({ doctor: slugSchema.nullable(), starts: z.iso.date(), ends: z.iso.date() })
  .refine(({ starts, ends }) => starts <= ends && Date.parse(ends) - Date.parse(starts) <= 366 * 24 * 60 * 60 * 1000)

export type ManualBooking = z.input<typeof manualBookingSchema>
export type WorkingDay = z.input<typeof daySchema>
export type NewDayOff = z.input<typeof dayOffSchema>
