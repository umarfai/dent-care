import "server-only"

import type { Locale } from "@/i18n/routing"

import { createSupabaseClient } from "./supabase"

export type NewBooking = {
  name: string
  phone: string // +7XXXXXXXXXX
  service?: string
  preferredTime?: string
  locale: Locale
  consentAt: Date
}

// Сохраняет заявку. Данные должны быть уже проверены через Zod.
// Возвращает false, если сохранить не удалось.
export const createBooking = async (booking: NewBooking): Promise<boolean> => {
  const { error, status } = await createSupabaseClient()
    .from("bookings")
    .insert({
      name: booking.name,
      phone: booking.phone,
      service: booking.service || null,
      preferred_time: booking.preferredTime || null,
      locale: booking.locale,
      consent_at: booking.consentAt.toISOString(),
    })

  if (error) {
    // Только код: в details могут быть персональные данные.
    console.error("Заявка не сохранена, код ошибки:", error.code || "нет", "HTTP-статус:", status)
    return false
  }

  return true
}
