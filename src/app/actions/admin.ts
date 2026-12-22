"use server"

import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { z } from "zod"

import { getAdminSession, requireAdmin } from "@/lib/admin-auth"
import { type BookingPage, listBookings } from "@/lib/admin-bookings"
import { type BookingFilters, bookingFiltersSchema, type BookingUpdate, bookingUpdateSchema } from "@/lib/admin-validation"
import { overlapCode } from "@/lib/bookings"
import { createCookieClient } from "@/lib/cookie-client"
import { takeCodeAttempt, takeLoginAttempt } from "@/lib/rate-limit"

export type LoginError = "wrong" | "limited" | "wrongCode" | "failed" | null
export type EnrollState = { qrCode: string; secret: string } | "failed" | null
// busy - на это время у врача уже есть другая запись.
export type ActionError = "denied" | "failed" | "busy"

const credentialsSchema = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) })
const codeSchema = z.string().transform((value) => value.replace(/\s/g, "")).pipe(z.string().regex(/^\d{6}$/))

const logError = (text: string, error: unknown) =>
  console.error(text, error instanceof Error ? error.message : "неизвестная ошибка")

// Шаг 1: почта и пароль.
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
  redirect("/admin/login")
}

// Шаг 2 при первом входе: QR-код для приложения с кодами.
// Если второй фактор уже подключён, Supabase не даст добавить новый без кода от старого.
export async function startEnroll(): Promise<EnrollState> {
  try {
    const session = await getAdminSession()
    if (!session) return "failed"
    const { mfa } = session.supabase.auth

    const { data: factors, error: listError } = await mfa.listFactors()
    if (listError || factors.totp.length > 0) return "failed"
    // Остатки прерванной настройки мешают начать заново.
    for (const factor of factors.all) await mfa.unenroll({ factorId: factor.id })

    const { data, error } = await mfa.enroll({ factorType: "totp", issuer: "Dent Care" })
    return error ? "failed" : { qrCode: data.totp.qr_code, secret: data.totp.secret }
  } catch (error) {
    logError("Второй фактор не создан:", error)
    return "failed"
  }
}

// Шаг 3: шестизначный код из приложения.
export async function verifyCode(_: LoginError, form: FormData): Promise<LoginError> {
  const code = codeSchema.safeParse(form.get("code"))
  if (!code.success) return "wrongCode"

  try {
    const session = await getAdminSession()
    if (!session) return "failed"
    if (!(await takeCodeAttempt(session.userId))) return "limited"

    const { mfa } = session.supabase.auth
    const { data: factors } = await mfa.listFactors()
    const factor = factors?.totp[0] ?? factors?.all.find((item) => item.factor_type === "totp")
    if (!factor) return "failed"

    const { error } = await mfa.challengeAndVerify({ factorId: factor.id, code: code.data })
    if (error) return error.status && error.status < 500 ? "wrongCode" : "failed"
  } catch (error) {
    logError("Код не проверен:", error)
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
