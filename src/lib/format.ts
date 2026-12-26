import type { Locale } from "@/i18n/routing"

const currency = "₸"

// 15000 -> "15 000 ₸"
export const formatPrice = (value: number) =>
  `${new Intl.NumberFormat("ru-RU").format(value)} ${currency}`

// Казахские названия пишем сами: Chrome их не знает и вместо даты показывает "M12 23, Wed".
const kkMonths = [
  "қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым",
  "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан",
]
const kkWeekdays = ["жс", "дс", "сс", "ср", "бс", "жм", "сб"]

const ruDate = (date: Date, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", timeZone: "UTC", ...options }).format(date)

// "2026-11-14" -> "14 ноября 2026 г."
export const formatDate = (value: string, locale: Locale) => {
  const date = new Date(value)
  if (locale === "ru") return ruDate(date, { year: "numeric" })
  return `${date.getUTCFullYear()} ж. ${date.getUTCDate()} ${kkMonths[date.getUTCMonth()]}`
}

// "2026-11-14" -> "сб, 14 ноября"
export const formatDay = (value: string, locale: Locale) => {
  const date = new Date(value)
  if (locale === "ru") return ruDate(date, { weekday: "short" })
  return `${date.getUTCDate()} ${kkMonths[date.getUTCMonth()]}, ${kkWeekdays[date.getUTCDay()]}`
}

// Неделя с понедельника: "21 декабря - 27 декабря 2026 г."
export const formatWeek = (from: string, to: string) => `${ruDate(new Date(from), {})} - ${formatDate(to, "ru")}`
