import "server-only"

import type { SupabaseClient } from "@supabase/supabase-js"
import type { z } from "zod"

import type { BookingStatus, bookingFiltersSchema } from "./admin-validation"
import type { Localized } from "./content-schema"

const pageSize = 50

export type AdminBooking = {
  id: string
  createdAt: string
  name: string
  phone: string
  service: string
  preferredTime: string
  // Пусто у заявки «перезвоните мне».
  doctor: string
  startsAt: string
  locale: string
  status: BookingStatus
  note: string
}

export type BookingPage = { bookings: AdminBooking[]; hasMore: boolean }

type Row = {
  id: string
  created_at: string
  name: string
  phone: string
  service: string | null
  preferred_time: string | null
  doctor: string | null
  starts_at: string | null
  locale: string
  status: BookingStatus
  note: string
}

// В базе номера вида +7701..., а искать могут и как 8701...: пробуем оба варианта.
const phoneParts = (value: string) => {
  const digits = value.replace(/\D/g, "")
  if (!digits) return null
  return digits.length > 1 && digits.startsWith("8") ? [digits, `+7${digits.slice(1)}`] : [digits]
}

export const listBookings = async (
  supabase: SupabaseClient,
  { status, from, to, phone, before }: z.output<typeof bookingFiltersSchema>
): Promise<BookingPage> => {
  // Названия берём прямо из базы: у старой заявки услуга могла быть уже скрыта на сайте.
  const [{ data, error }, services, doctors] = await Promise.all([
    supabase.rpc("list_bookings", {
      p_status: status || null,
      p_from: from || null,
      p_to: to || null,
      p_phones: phoneParts(phone),
      p_before_at: before?.createdAt ?? null,
      p_before_id: before?.id ?? null,
      // Одна лишняя строка показывает, есть ли продолжение.
      p_limit: pageSize + 1,
    }),
    supabase.from("services").select("slug, title"),
    supabase.from("doctors").select("slug, name"),
  ])
  if (error) throw new Error(`Заявки не загружены, код ошибки: ${error.code || "нет"}`)

  const rows = data as Row[]
  const titles = new Map(services.data?.map(({ slug, title }) => [slug, (title as Localized).ru]))
  const names = new Map(doctors.data?.map(({ slug, name }) => [slug, (name as Localized).ru]))
  return {
    hasMore: rows.length > pageSize,
    bookings: rows.slice(0, pageSize).map((row) => ({
      id: row.id,
      createdAt: row.created_at,
      name: row.name,
      phone: row.phone,
      service: row.service ? (titles.get(row.service) ?? row.service) : "",
      preferredTime: row.preferred_time ?? "",
      doctor: row.doctor ? (names.get(row.doctor) ?? row.doctor) : "",
      startsAt: row.starts_at ?? "",
      locale: row.locale,
      status: row.status,
      note: row.note,
    })),
  }
}
