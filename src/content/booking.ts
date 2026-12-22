// Варианты удобного времени в форме записи. label.ru видит администратор в базе и в Telegram.
import type { Localized } from "@/lib/content-schema"

export const bookingTimes = [
  { value: "asap", label: { ru: "Как можно скорее", kk: "Мүмкіндігінше тезірек" } },
  { value: "morning", label: { ru: "Утром, до 12:00", kk: "Таңертең, 12:00-ге дейін" } },
  { value: "day", label: { ru: "Днём, 12:00–17:00", kk: "Күндіз, 12:00–17:00" } },
  { value: "evening", label: { ru: "Вечером, после 17:00", kk: "Кешке, 17:00-ден кейін" } },
] as const satisfies readonly { value: string; label: Localized }[]
