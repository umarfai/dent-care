"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { requireAdmin } from "@/lib/admin-auth"
import { type BookingPage, listBookings } from "@/lib/admin-bookings"
import { type BookingFilters, bookingFiltersSchema, type BookingUpdate, bookingUpdateSchema } from "@/lib/admin-validation"
import { overlapCode } from "@/lib/bookings"
import { createCookieClient } from "@/lib/cookie-client"
import { takeLoginAttempt } from "@/lib/rate-limit"

export type LoginError = "wrong" | "limited" | "failed" | null
// busy - на это время у врача уже есть другая запись.
export type ActionError = "denied" | "failed" | "busy"

const credentialsSchema = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) })

const logError = (text: string, error: unknown) =>
  console.error(text, error instanceof Error ? error.message : "неизвестная ошибка")

// Вход по почте и паролю.
export async function signIn(_: LoginError, form: FormData): Promise<LoginError> {
  const parsed = credentialsSchema.safeParse({ email: form.get("email"), password: form.get("password") })
  if (!parsed.success) return "wrong"

  try {
    if (!(await takeLoginAttempt(await headers()))) return "limited"

    const supabase = await createCookieClient("admin")
    const { data, error } = await supabase.auth.signInWithPassword(parsed.data)
    if (error) return error.status === 400 ? "wrong" : "failed"

    const { data: admin, error: roleError } = await supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle()
    if (!admin) {
      await supabase.auth.signOut({ scope: "local" })
      // Ответ такой же, как при неверном пароле: не подсказываем, что аккаунт существует.
      return roleError ? "failed" : "wrong"
    }
  } catch (error) {
    logError("Вход не выполнен:", error)
    return "failed"
  }
  redirect("/admin")
}

// Роль здесь не нужна: действие завершает только собственный вход.
export async function signOut() {
  const supabase = await createCookieClient("admin")
  await supabase.auth.signOut({ scope: "local" })
  redirect("/admin/login")
}

export async function searchBookings(input: BookingFilters): Promise<BookingPage | ActionError> {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"

    const filters = bookingFiltersSchema.safeParse(input)
    if (!filters.success) return "failed"
    return await listBookings(session.supabase, filters.data)
  } catch (error) {
    logError("Поиск заявок:", error)
    return "failed"
  }
}

// Запись в журнал делает сама база в той же транзакции (функция update_booking).
export async function updateBooking(input: BookingUpdate): Promise<{ note: string | null } | ActionError> {
  try {
    const session = await requireAdmin()
    if (!session) return "denied"

    const update = bookingUpdateSchema.safeParse(input)
    if (!update.success) return "failed"

    const { id, status, note } = update.data
    const { error } = await session.supabase.rpc("update_booking", { p_id: id, p_status: status, p_note: note })
    if (error?.code === overlapCode) return "busy"
    if (error) {
      console.error("Заявка не изменена, код ошибки:", error.code || "нет")
      return "failed"
    }
    return { note }
  } catch (error) {
    logError("Изменение заявки:", error)
    return "failed"
  }
}
