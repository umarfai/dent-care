import "server-only"

import type { AdminSession } from "./admin-auth"
import type { ClinicFields, DoctorFields, PriceItem, ReviewFields, ServiceFields } from "./content-schema"

// Контент для админки: прямо из базы, без кеша и вместе со скрытым.
type Supabase = AdminSession["supabase"]

const rows = async <T>(query: PromiseLike<{ data: unknown; error: { code?: string } | null }>) => {
  const { data, error } = await query
  if (error) throw new Error(`Контент не загружен, код ошибки: ${error.code || "нет"}`)
  return data as T[]
}

export const listServices = (supabase: Supabase) =>
  rows<ServiceFields & { slug: string }>(supabase.from("services").select().order("position").order("slug"))

export const listDoctors = (supabase: Supabase) =>
  rows<DoctorFields & { slug: string }>(supabase.from("doctors").select().order("position").order("slug"))

export const listPrices = (supabase: Supabase) =>
  rows<PriceItem & { service: string | null }>(supabase.from("prices").select().order("position"))

export const listReviews = (supabase: Supabase) =>
  rows<ReviewFields & { id: string }>(
    supabase.from("reviews").select().order("date", { ascending: false }).order("id")
  )

export const getClinicRow = async (supabase: Supabase) =>
  (await rows<ClinicFields>(supabase.from("clinic").select()))[0]
