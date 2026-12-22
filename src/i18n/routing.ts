import { defineRouting } from "next-intl/routing"

// Языки сайта: ru - основной, kk - казахский.
export const routing = defineRouting({
  locales: ["ru", "kk"],
  defaultLocale: "ru",
  // Ссылки hreflang ставят сами страницы (src/lib/seo.ts), дублировать их в заголовках ответа не нужно.
  alternateLinks: false,
})

export type Locale = (typeof routing.locales)[number]
