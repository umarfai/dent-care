import "server-only"

import type { Locale } from "@/i18n/routing"

import { createSupabaseClient } from "./supabase"

export type NewBooking = {
  name: string
  phone: string // +7XXXXXXXXXX
  service?: string
  preferredTime?: string
  // Запись на точное время. Без неё это заявка «перезвоните мне».
  appointment?: { doctor: string; startsAt: Date; endsAt: Date }
  locale: Locale
  consentAt: Date
  // Пациент, который вошёл в кабинет. Пусто - записался гость.
  patientId?: string
}

// Код PostgreSQL: сработал запрет bookings_no_overlap.
export const overlapCode = "23P01"

// Сохраняет заявку. Данные должны быть уже проверены через Zod.
// busy - это время только что занял кто-то другой.
export const createBooking = async (booking: NewBooking): Promise<"saved" | "busy" | "failed"> => {
  const { error, status } = await createSupabaseClient()
    .from("bookings")
    .insert({
      name: booking.name,
      phone: booking.phone,
      service: booking.service || null,
      preferred_time: booking.preferredTime || null,
      doctor: booking.appointment?.doctor ?? null,
      starts_at: booking.appointment?.startsAt.toISOString() ?? null,
      ends_at: booking.appointment?.endsAt.toISOString() ?? null,
      locale: booking.locale,
      consent_at: booking.consentAt.toISOString(),
      ...(booking.patientId ? { patient_id: booking.patientId } : {}),
    })

  if (error?.code === overlapCode) return "busy"
  if (error) {
    // Только код: в details могут быть персональные данные.
    console.error("Заявка не сохранена, код ошибки:", error.code || "нет", "HTTP-статус:", status)
    return "failed"
  }

  return "saved"
}
