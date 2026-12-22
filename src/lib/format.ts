import { currency } from "@/content/services"
import type { Locale } from "@/i18n/routing"

// 15000 -> "15 000 ₸"
export const formatPrice = (value: number) =>
  `${new Intl.NumberFormat("ru-RU").format(value)} ${currency}`

// "2026-11-14" -> "14 ноября 2026 г."
export const formatDate = (date: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "kk" ? "kk-KZ" : "ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date))
