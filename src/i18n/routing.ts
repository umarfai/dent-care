import { defineRouting } from "next-intl/routing"

// Языки сайта: ru - основной, kk - казахский.
export const routing = defineRouting({
  locales: ["ru", "kk"],
  defaultLocale: "ru",
})

export type Locale = (typeof routing.locales)[number]
