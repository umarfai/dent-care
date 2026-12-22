"use server"

import { headers } from "next/headers"
import { hasLocale } from "next-intl"

import { bookingTimes } from "@/content/booking"
import { routing, type Locale } from "@/i18n/routing"
import { createBooking } from "@/lib/bookings"
import { getService } from "@/lib/content"
import { takeBookingAttempt } from "@/lib/rate-limit"
import { notifyBooking } from "@/lib/telegram"
import { bookingSchema, type BookingInput } from "@/lib/validation"

// limited - слишком много заявок с одного адреса, failed - заявка не сохранена.
export type BookingResult = "success" | "failed" | "limited"

// Принимает заявку: проверка -> лимит -> Supabase -> Telegram.
export async function submitBooking(input: BookingInput, locale: Locale): Promise<BookingResult> {
  // Типы на сервере ничего не гарантируют: запрос можно отправить и в обход формы.
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success || !hasLocale(routing.locales, locale)) return "failed"

  const { name, phone, consent, website, ...choice } = parsed.data
  if (!consent) return "failed"

  // Бот заполнил ловушку: делаем вид, что всё прошло, но ничего не сохраняем.
  if (website) return "success"

  const time = bookingTimes.find((item) => item.value === choice.time)?.label.ru

  let serviceTitle: string | undefined
  try {
    if (!(await takeBookingAttempt(await headers()))) return "limited"

    // Скрытой или несуществующей услуги здесь нет.
    const service = choice.service ? await getService(choice.service) : undefined
    if (choice.service && !service) return "failed"
    serviceTitle = service?.title.ru

    const saved = await createBooking({
      name,
      phone,
      service: service?.slug,
      preferredTime: time,
      locale,
      consentAt: new Date(),
    })
    if (!saved) return "failed"
  } catch (error) {
    console.error("Заявка не сохранена:", error instanceof Error ? error.name : "неизвестная ошибка")
    return "failed"
  }

  await notifyBooking({
    name,
    phone,
    service: serviceTitle,
    time,
    language: locale === "kk" ? "казахский" : "русский",
  })
  return "success"
}
