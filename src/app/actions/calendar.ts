"use server"

import { refresh } from "next/cache"
import { z } from "zod"

import type { SaveResult } from "@/app/actions/content"
import { type AdminSession, requireAdmin } from "@/lib/admin-auth"
import {
  type CalendarPage,
  dayOffSchema,
  doctorHoursSchema,
  loadAdminCalendar,
  type ManualBooking,
  manualBookingSchema,
  type NewDayOff,
  rangeSchema,
  type WorkingDay,
} from "@/lib/admin-calendar"
import { overlapCode } from "@/lib/bookings"
import { toInstant } from "@/lib/calendar"

const logError = (text: string, error: unknown) =>
  console.error(text, error instanceof Error ? error.message : "неизвестная ошибка")

export async function getCalendar(
  doctors: string[],
  from: string,
  to: string
): Promise<CalendarPage | "denied" | "failed"> {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"
    const range = rangeSchema.safeParse({ doctors, from, to })
    if (!range.success) return "failed"
    return await loadAdminCalendar(session.supabase, range.data.doctors, range.data.from, range.data.to)
  } catch (error) {
    logError("Календарь:", error)
    return "failed"
  }
}

// Общий путь правки: роль -> проверка -> база. Сбрасывать кеш сайта не нужно: свободное время форма всегда берёт из базы.
const change = async <T>(
  schema: z.ZodType<T>,
  input: unknown,
  run: (supabase: AdminSession["supabase"], value: T) => PromiseLike<{ error: { code?: string } | null }>
): Promise<SaveResult> => {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"
    const parsed = schema.safeParse(input)
    if (!parsed.success) return "invalid"

    const { error } = await run(session.supabase, parsed.data)
    if (error) {
      if (error.code === overlapCode) return "taken"
      console.error("Расписание не сохранено, код ошибки:", error.code || "нет")
      return "failed"
    }
  } catch (error) {
    logError("Расписание не сохранено:", error)
    return "failed"
  }
  refresh()
  return "saved"
}

// Ручная запись, например по звонку. Пересечение с другой записью запретит сама база.
export async function createAppointment(input: ManualBooking): Promise<SaveResult> {
  return change(manualBookingSchema, input, (supabase, value) => {
    const startsAt = toInstant(value.date, value.time)
    return supabase.rpc("admin_create_booking", {
      p_name: value.name,
      p_phone: value.phone,
      p_service: value.service || null,
      p_doctor: value.doctor,
      p_starts_at: startsAt.toISOString(),
      p_ends_at: new Date(startsAt.getTime() + value.minutes * 60_000).toISOString(),
      p_note: value.note,
      p_gender: value.gender || null,
    })
  })
}

export async function saveDoctorHours(doctor: string, days: WorkingDay[]): Promise<SaveResult> {
  return change(doctorHoursSchema, { doctor, days }, (supabase, value) =>
    supabase.rpc("save_doctor_hours", { p_doctor: value.doctor, p_hours: value.days })
  )
}

export async function addDayOff(input: NewDayOff): Promise<SaveResult> {
  return change(dayOffSchema, input, (supabase, value) => supabase.from("days_off").insert(value))
}

export async function deleteDayOff(id: string): Promise<SaveResult> {
  return change(z.uuid(), id, (supabase, value) => supabase.from("days_off").delete().eq("id", value))
}
