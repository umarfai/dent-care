"use server"

import { refresh } from "next/cache"
import { headers } from "next/headers"
import { hasLocale } from "next-intl"

import { bookingTimes } from "@/content/booking"
import { routing, type Locale } from "@/i18n/routing"
import { createBooking } from "@/lib/bookings"
import { addDays, daysAhead, type FreeDay, freeDays, freeTimes, isBookableDate, toClinicTime, toInstant } from "@/lib/calendar"
import { loadCalendarData } from "@/lib/calendar-data"
import { type Doctor, getContent, getService, type Service } from "@/lib/content"
import { formatDay } from "@/lib/format"
import { getPatientSession } from "@/lib/patient-auth"
import { takeBookingAttempt } from "@/lib/rate-limit"
import { createSupabaseClient } from "@/lib/supabase"
import { notifyBooking } from "@/lib/telegram"
import { bookingSchema, type BookingInput } from "@/lib/validation"

// limited - слишком много заявок с одного адреса, busy - время уже занято, failed - заявка не сохранена.
export type BookingResult = "success" | "failed" | "limited" | "busy"

const logError = (text: string, error: unknown) =>
  console.error(text, error instanceof Error ? error.name : "неизвестная ошибка")

// Врачи, которые оказывают услугу. doctor "" - любой.
const doctorsFor = async (service: string, doctor: string): Promise<Doctor[]> =>
  (await getContent()).doctors.filter(
    ({ slug, services }) => services.includes(service) && (doctor === "" || slug === doctor)
  )

const loadFor = (doctors: Doctor[], from: string, to: string) =>
  loadCalendarData(createSupabaseClient(), doctors.map(({ slug }) => slug), from, to)

// Свободное время для формы. Чужих записей в ответе нет, только само время.
export async function getFreeDays(service: string, doctor: string): Promise<FreeDay[] | "failed"> {
  try {
    if (typeof service !== "string" || typeof doctor !== "string") return "failed"
    const found = await getService(service)
    if (!found) return "failed"
    const doctors = await doctorsFor(service, doctor)
    if (doctors.length === 0) return []

    const now = new Date()
    const today = toClinicTime(now).date
    const data = await loadFor(doctors, today, addDays(today, daysAhead))
    return freeDays(data, doctors.map(({ slug }) => slug), found.minutes, now)
  } catch (error) {
    logError("Свободное время не загружено:", error)
    return "failed"
  }
}

type Patient = { name: string; phone: string; locale: Locale; consentAt: Date; patientId?: string }

// Занимает время у первого свободного врача. Пока мы считали, время мог занять другой человек:
// тогда откажет сама база, и мы попробуем следующего врача.
const bookSlot = async (patient: Patient, service: Service, doctor: string, slot: string) => {
  const [date, time] = slot.split("T")
  const now = new Date()
  if (!isBookableDate(date, now)) return "busy"

  const doctors = await doctorsFor(service.slug, doctor)
  const data = await loadFor(doctors, date, date)
  const startsAt = toInstant(date, time)
  const endsAt = new Date(startsAt.getTime() + service.minutes * 60_000)

  for (const { slug, name } of doctors) {
    if (!freeTimes(data, slug, date, service.minutes, now).includes(time)) continue
    const result = await createBooking({
      ...patient,
      service: service.slug,
      appointment: { doctor: slug, startsAt, endsAt },
    })
    if (result === "failed") return "failed"
    if (result === "saved") return { time: `${formatDay(date, "ru")}, ${time}`, doctor: name.ru }
  }
  return "busy"
}

// Принимает заявку: проверка -> лимит -> Supabase -> Telegram.
export async function submitBooking(input: BookingInput, locale: Locale): Promise<BookingResult> {
  // Типы на сервере ничего не гарантируют: запрос можно отправить и в обход формы.
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success || !hasLocale(routing.locales, locale)) return "failed"

  const { name, phone, consent, website, ...choice } = parsed.data
  if (!consent) return "failed"

  // Бот заполнил ловушку: делаем вид, что всё прошло, но ничего не сохраняем.
  if (website) return "success"

  const patient: Patient = { name, phone, locale, consentAt: new Date() }
  let time: string | undefined
  let appointment: { time: string; doctor: string } | undefined
  let service: Service | undefined
  try {
    if (!(await takeBookingAttempt(await headers()))) return "limited"

    // Вход не проверился - записываем как гостя: потерять пациента хуже, чем связь с кабинетом.
    patient.patientId = (await getPatientSession().catch(() => null))?.userId

    // Скрытой или несуществующей услуги здесь нет.
    service = choice.service ? await getService(choice.service) : undefined
    if (choice.service && !service) return "failed"

    if (choice.mode === "slot") {
      if (!service) return "failed"
      const result = await bookSlot(patient, service, choice.doctor, choice.slot)
      if (typeof result === "string") return result
      appointment = result
    } else {
      time = bookingTimes.find((item) => item.value === choice.time)?.label.ru
      const result = await createBooking({ ...patient, service: service?.slug, preferredTime: time })
      if (result !== "saved") return "failed"
    }
  } catch (error) {
    logError("Заявка не сохранена:", error)
    return "failed"
  }

  await notifyBooking({
    name,
    phone,
    service: service?.title.ru,
    time,
    appointment,
    language: locale === "kk" ? "казахский" : "русский",
  })
  // Новая запись сразу появляется в открытом кабинете.
  if (patient.patientId) refresh()
  return "success"
}
