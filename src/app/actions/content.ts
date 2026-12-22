"use server"

import { randomUUID } from "node:crypto"

import { refresh, revalidateTag } from "next/cache"
import { z } from "zod"

import { type AdminSession, requireAdmin } from "@/lib/admin-auth"
import { contentTag, photoUrl } from "@/lib/content"
import {
  type ClinicFields,
  clinicSchema,
  type DoctorFields,
  doctorSchema,
  photoMaxBytes,
  type PriceItem,
  priceListSchema,
  type ReviewFields,
  reviewSchema,
  type ServiceFields,
  serviceSchema,
  slugSchema,
} from "@/lib/content-schema"

export type SaveError = "denied" | "invalid" | "taken" | "failed"
export type SaveResult = "saved" | SaveError

type Response = { data: unknown; error: { code?: string } | null }

// Общий путь любой правки: роль -> проверка -> база -> обновление сайта.
// Журнал ведёт сама база (триггер log_content_change).
const change = async <T>(
  schema: z.ZodType<T>,
  input: unknown,
  run: (supabase: AdminSession["supabase"], value: T) => PromiseLike<Response>
): Promise<SaveResult> => {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"

    const parsed = schema.safeParse(input)
    if (!parsed.success) return "invalid"

    const { data, error } = await run(session.supabase, parsed.data)
    if (error) {
      console.error("Контент не сохранён, код ошибки:", error.code || "нет")
      return error.code === "23505" ? "taken" : "failed"
    }
    // Пустой ответ: такой строки в базе уже нет.
    if (Array.isArray(data) && data.length === 0) return "failed"
  } catch (error) {
    console.error("Контент не сохранён:", error instanceof Error ? error.message : "неизвестная ошибка")
    return "failed"
  }

  // "max": страница обновляется в фоне при первом открытии. Если база в этот момент недоступна,
  // посетитель видит прошлую версию, а не ошибку. updateTag так не умеет.
  revalidateTag(contentTag, "max")
  refresh()
  return "saved"
}

export async function saveService(slug: string, isNew: boolean, fields: ServiceFields): Promise<SaveResult> {
  return change(z.object({ slug: slugSchema, fields: serviceSchema }), { slug, fields }, (supabase, value) =>
    isNew
      ? supabase.from("services").insert({ slug: value.slug, ...value.fields })
      : supabase.from("services").update(value.fields).eq("slug", value.slug).select("slug")
  )
}

export async function saveDoctor(slug: string, isNew: boolean, fields: DoctorFields): Promise<SaveResult> {
  return change(z.object({ slug: slugSchema, fields: doctorSchema }), { slug, fields }, (supabase, value) =>
    isNew
      ? supabase.from("doctors").insert({ slug: value.slug, ...value.fields })
      : supabase.from("doctors").update(value.fields).eq("slug", value.slug).select("slug")
  )
}

// service null - раздел «Консультация и диагностика».
// removed - id строк, которые удалил сам администратор.
export async function savePrices(service: string | null, items: PriceItem[], removed: string[]): Promise<SaveResult> {
  const schema = z.object({
    service: slugSchema.nullable(),
    items: priceListSchema,
    removed: z.array(z.uuid()).max(100),
  })
  return change(schema, { service, items, removed }, (supabase, value) =>
    supabase.rpc("save_prices", { p_service: value.service, p_items: value.items, p_removed: value.removed })
  )
}

// id null - новый отзыв.
export async function saveReview(id: string | null, fields: ReviewFields): Promise<SaveResult> {
  return change(z.object({ id: z.uuid().nullable(), fields: reviewSchema }), { id, fields }, (supabase, value) =>
    value.id === null
      ? supabase.from("reviews").insert(value.fields)
      : supabase.from("reviews").update(value.fields).eq("id", value.id).select("id")
  )
}

export async function deleteReview(id: string): Promise<SaveResult> {
  return change(z.uuid(), id, (supabase, value) => supabase.from("reviews").delete().eq("id", value).select("id"))
}

export async function saveClinic(fields: ClinicFields): Promise<SaveResult> {
  return change(clinicSchema, fields, (supabase, value) =>
    supabase.from("clinic").update(value).eq("id", true).select("id")
  )
}

// Принимает только JPEG: в него любое фото превращает браузер (PhotoField). Имя файла придумывает сервер.
export async function uploadPhoto(form: FormData): Promise<{ photo: string; url: string } | SaveError> {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"

    const file = form.get("photo")
    if (!(file instanceof File) || file.size > photoMaxBytes) return "invalid"
    const bytes = new Uint8Array(await file.arrayBuffer())
    // Тип файла в запросе можно подделать, поэтому смотрим на первые байты самого файла.
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) return "invalid"

    const photo = `${randomUUID()}.jpg`
    const { error } = await session.supabase.storage
      .from("content")
      .upload(photo, bytes, { contentType: "image/jpeg", cacheControl: "31536000" })
    if (error) {
      console.error("Фото не загружено:", error.message)
      return "failed"
    }
    return { photo, url: photoUrl(photo) }
  } catch (error) {
    console.error("Фото не загружено:", error instanceof Error ? error.message : "неизвестная ошибка")
    return "failed"
  }
}
