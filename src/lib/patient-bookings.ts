import "server-only"

import type { BookingStatus } from "./admin-validation"
import { changeHours } from "./calendar"
import type { Localized } from "./content-schema"
import type { PatientSession } from "./patient-auth"

export type PatientBooking = {
  id: string
  created_at: string
  status: BookingStatus
  preferred_time: string | null
  // Пусто у заявки «перезвоните мне».
  starts_at: string | null
  ends_at: string | null
  service: string | null
  service_title: Localized | null
  doctor: string | null
  doctor_name: Localized | null
}
export type Profile = { name: string; phone: string }

// Чьи записи отдать, решает база по самому входу: номер пациента сюда не передаётся.
export const loadBookings = async (supabase: PatientSession["supabase"]): Promise<PatientBooking[]> => {
  const { data, error } = await supabase.rpc("my_bookings")
  if (error) throw new Error(`Записи пациента не загружены, код ошибки: ${error.code || "нет"}`)
  return data as PatientBooking[]
}

export const loadProfile = async ({ supabase, userId }: PatientSession): Promise<Profile | null> => {
  const { data, error } = await supabase.from("patients").select("name, phone").eq("user_id", userId).maybeSingle()
  if (error) throw new Error(`Профиль не загружен, код ошибки: ${error.code || "нет"}`)
  return data
}

const isActive = ({ status }: PatientBooking) => status === "new" || status === "confirmed"

// Предстоящие - ближайшая сверху, прошлые и отменённые - последняя сверху.
export const splitBookings = (bookings: PatientBooking[], now: Date) => {
  const isUpcoming = (item: PatientBooking) =>
    isActive(item) && (item.ends_at === null || Date.parse(item.ends_at) > now.getTime())
  return {
    upcoming: bookings.filter(isUpcoming).reverse(),
    past: bookings.filter((item) => !isUpcoming(item)),
  }
}

export const canChange = (booking: PatientBooking, now: Date) =>
  isActive(booking) &&
  (booking.starts_at === null || Date.parse(booking.starts_at) - now.getTime() >= changeHours * 60 * 60 * 1000)
