"use server"

import { hasLocale } from "next-intl"

import { bookingTimes } from "@/content/booking"
import { getService } from "@/content/services"
import { routing, type Locale } from "@/i18n/routing"
import { createBooking } from "@/lib/bookings"
import { notifyBooking } from "@/lib/telegram"
import { bookingSchema, type BookingInput } from "@/lib/validation"

// Принимает заявку: проверка -> Supabase -> Telegram. Возвращает false, если заявка не сохранена.
export async function submitBooking(input: BookingInput, locale: Locale): Promise<boolean> {
  // Типы на сервере ничего не гарантируют: запрос можно отправить и в обход формы.
  const parsed = bookingSchema.safeParse(input)
  if (!parsed.success || !hasLocale(routing.locales, locale)) return false

  const { name, phone, consent, website, ...choice } = parsed.data
  if (!consent) return false

  // Бот заполнил ловушку: делаем вид, что всё прошло, но ничего не сохраняем.
  if (website) return true

  const service = choice.service ? getService(choice.service) : undefined
  if (choice.service && !service) return false
  const time = bookingTimes.find((item) => item.value === choice.time)?.label.ru

  try {
    const saved = await createBooking({
      name,
      phone,
      service: service?.slug,
      preferredTime: time,
      locale,
      consentAt: new Date(),
    })
    if (!saved) return false
  } catch (error) {
    console.error("Заявка не сохранена:", error instanceof Error ? error.name : "неизвестная ошибка")
    return false
  }

  await notifyBooking({
    name,
    phone,
    service: service?.title.ru,
    time,
    language: locale === "kk" ? "казахский" : "русский",
  })
  return true
}
