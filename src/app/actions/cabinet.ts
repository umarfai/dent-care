"use server"

import { refresh } from "next/cache"
import { headers } from "next/headers"
import { z } from "zod"

import { overlapCode } from "@/lib/bookings"
import { freeTimes, isBookableDate, toClinicTime, toInstant } from "@/lib/calendar"
import { loadCalendarData } from "@/lib/calendar-data"
import { getDoctor, getService } from "@/lib/content"
import { createCookieClient } from "@/lib/cookie-client"
import { formatDay } from "@/lib/format"
import { getPatientSession, type PatientSession } from "@/lib/patient-auth"
import { loadBookings, type Profile } from "@/lib/patient-bookings"
import { takeBookingAttempt, takeEmailAttempt, takeEmailCodeAttempt } from "@/lib/rate-limit"
import { createSupabaseClient } from "@/lib/supabase"
import { notifyChange } from "@/lib/telegram"
import { contactSchema } from "@/lib/validation"

export type SignInResult = "sent" | "signedIn" | "email" | "consent" | "wrongCode" | "limited" | "failed"
// denied - вход закончился, late - до приёма меньше 24 часов, busy - время уже занято.
export type CabinetResult = "saved" | "denied" | "invalid" | "late" | "busy" | "limited" | "failed"

const emailSchema = z
  .string()
  .max(200)
  .transform((value) => value.trim().toLowerCase())
  .pipe(z.email())
// Длину кода (6-10 цифр) задают в настройках Supabase.
const codeSchema = z
  .string()
  .max(20)
  .transform((value) => value.replace(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6,10}$/))
const slotSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)

// Только текст наших собственных ошибок и коды: данных пациента в них нет.
const logError = (text: string, error: unknown) =>
  console.error(text, error instanceof Error ? error.message : "неизвестная ошибка")

// Шаг 1: письмо с кодом. Ответ одинаковый, есть такой аккаунт или нет.
export async function requestCode(email: string, consent: boolean): Promise<SignInResult> {
  const parsed = emailSchema.safeParse(email)
  if (!parsed.success) return "email"
  if (consent !== true) return "consent"

  try {
    if (!(await takeEmailAttempt(await headers(), parsed.data))) return "limited"

    const supabase = await createCookieClient("patient")
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      // Сохраняется вместе с новым аккаунтом: когда пациент дал согласие.
      options: { shouldCreateUser: true, data: { consent_at: new Date().toISOString() } },
    })
    if (!error) return "sent"
    if (error.status === 429) return "limited"
    if (error.code === "email_address_invalid" || error.code === "validation_failed") return "email"
    console.error("Код для входа не отправлен:", error.code ?? error.status ?? "нет кода")
    return "failed"
  } catch (error) {
    logError("Код для входа не отправлен:", error)
    return "failed"
  }
}

// Шаг 2: код из письма. После него страница показывает кабинет.
export async function verifyEmailCode(email: string, code: string): Promise<SignInResult> {
  const parsedEmail = emailSchema.safeParse(email)
  const parsedCode = codeSchema.safeParse(code)
  if (!parsedEmail.success || !parsedCode.success) return "wrongCode"

  try {
    if (!(await takeEmailCodeAttempt(parsedEmail.data))) return "limited"

    const supabase = await createCookieClient("patient")
    const { error } = await supabase.auth.verifyOtp({ email: parsedEmail.data, token: parsedCode.data, type: "email" })
    if (error) return error.status && error.status < 500 ? "wrongCode" : "failed"
  } catch (error) {
    logError("Код не проверен:", error)
    return "failed"
  }
  refresh()
  return "signedIn"
}

export async function signOutPatient(): Promise<void> {
  const supabase = await createCookieClient("patient")
  await supabase.auth.signOut({ scope: "local" })
  refresh()
}

// Общий путь: вход -> действие -> обновить страницу.
const run = async (
  title: string,
  action: (session: PatientSession) => Promise<CabinetResult>
): Promise<CabinetResult> => {
  let result: CabinetResult
  try {
    const session = await getPatientSession()
    if (!session) return "denied"
    result = await action(session)
  } catch (error) {
    logError(title, error)
    return "failed"
  }
  if (result === "saved") refresh()
  return result
}

const errorResult = (title: string, code: string | undefined): CabinetResult => {
  if (code === "DC024") return "late"
  if (code === overlapCode) return "busy"
  console.error(title, "код ошибки:", code || "нет")
  return "failed"
}

export async function saveProfile(input: Profile): Promise<CabinetResult> {
  return run("Профиль не сохранён:", async ({ supabase, userId }) => {
    const parsed = contactSchema.safeParse(input)
    if (!parsed.success) return "invalid"
    const { error } = await supabase.from("patients").upsert({ user_id: userId, ...parsed.data })
    return error ? errorResult("Профиль не сохранён:", error.code) : "saved"
  })
}

// Что вернула база об изменённой записи: нужно только для уведомления.
type Changed = { name: string; phone: string; doctor: string | null; starts_at: string | null }

const timeText = (instant: Date | string) => {
  const { date, time } = toClinicTime(instant)
  return `${formatDay(date, "ru")}, ${time}`
}

const notify = async (title: string, { name, phone, doctor, starts_at }: Changed, newTime?: Date) =>
  notifyChange({
    title,
    name,
    phone,
    doctor: doctor ? ((await getDoctor(doctor))?.name.ru ?? doctor) : undefined,
    time: starts_at ? timeText(starts_at) : undefined,
    newTime: newTime && timeText(newTime),
  })

// Своя ли это запись и не поздно ли, проверяет база (функция changeable_booking).
export async function cancelBooking(id: string): Promise<CabinetResult> {
  return run("Запись не отменена:", async ({ supabase }) => {
    if (!z.uuid().safeParse(id).success) return "invalid"
    const { data, error } = await supabase.rpc("cancel_my_booking", { p_id: id })
    if (error) return errorResult("Запись не отменена:", error.code)
    await notify("Пациент отменил запись", data as Changed)
    return "saved"
  })
}

// Убирает прошлую или отменённую запись из кабинета. У администратора она остаётся.
export async function hideBooking(id: string): Promise<CabinetResult> {
  return run("Запись не убрана:", async ({ supabase }) => {
    if (!z.uuid().safeParse(id).success) return "invalid"
    const { error } = await supabase.rpc("hide_my_booking", { p_id: id })
    return error ? errorResult("Запись не убрана:", error.code) : "saved"
  })
}

// Перенос на другое время к тому же врачу.
export async function moveBooking(id: string, slot: string): Promise<CabinetResult> {
  return run("Запись не перенесена:", async ({ supabase, userId }) => {
    if (!z.uuid().safeParse(id).success || !slotSchema.safeParse(slot).success) return "invalid"
    if (!(await takeBookingAttempt(await headers()))) return "limited"

    const booking = (await loadBookings(supabase)).find((item) => item.id === id)
    if (!booking?.service || !booking.doctor) return "invalid"
    // Услугу или врача могли скрыть на сайте: тогда перенести может только администратор.
    const [service, doctor] = await Promise.all([getService(booking.service), getDoctor(booking.doctor)])
    if (!service || !doctor?.services.includes(service.slug)) return "invalid"

    const [date, time] = slot.split("T")
    const now = new Date()
    if (!isBookableDate(date, now)) return "busy"
    const server = createSupabaseClient()
    const calendar = await loadCalendarData(server, [doctor.slug], date, date)
    if (!freeTimes(calendar, doctor.slug, date, service.minutes, now).includes(time)) return "busy"

    const startsAt = toInstant(date, time)
    const { data, error } = await server.rpc("move_patient_booking", {
      p_patient: userId,
      p_id: id,
      p_starts_at: startsAt.toISOString(),
      p_ends_at: new Date(startsAt.getTime() + service.minutes * 60_000).toISOString(),
    })
    if (error) return errorResult("Запись не перенесена:", error.code)
    await notify("Пациент перенёс запись", data as Changed, startsAt)
    return "saved"
  })
}

// Сначала данные, потом сам аккаунт. Если второй шаг не удался, можно нажать ещё раз.
export async function deleteAccount(): Promise<CabinetResult> {
  return run("Аккаунт не удалён:", async ({ supabase, userId }) => {
    const { data, error } = await supabase.rpc("delete_my_data")
    if (error) return errorResult("Аккаунт не удалён:", error.code)
    for (const booking of data as Changed[]) {
      await notify("Пациент удалил аккаунт, запись отменена", booking)
    }

    const { error: userError } = await createSupabaseClient().auth.admin.deleteUser(userId)
    if (userError) return errorResult("Аккаунт не удалён:", userError.code)
    // Аккаунта уже нет, остаётся забыть вход в этом браузере.
    await supabase.auth.signOut({ scope: "local" })
    return "saved"
  })
}
