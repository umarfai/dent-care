// Данные клиники. Телефон настоящий, остальное - заглушки (см. docs/TZ.md, "Статус данных").
import type { Locale } from "@/i18n/routing"

export type Localized = Record<Locale, string>
export type FaqItem = { question: Localized; answer: Localized }

export const clinic = {
  name: "Dent Care",
  phone: {
    display: "+7 (778) 137-07-87",
    href: "tel:+77781370787",
  },
  email: "info@dentcare.kz",
  city: { ru: "Алматы", kk: "Алматы" } satisfies Localized,
  address: {
    ru: "г. Алматы, ул. Примерная, 1",
    kk: "Алматы қ., Үлгі көшесі, 1",
  } satisfies Localized,
  // weekdays и hours читают и поисковики: дни - по-английски, часы - строго "09:00–20:00" через тире.
  schedule: [
    {
      days: { ru: "Пн–Сб", kk: "Дс–Сб" } satisfies Localized,
      weekdays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      hours: "09:00–20:00",
    },
    {
      days: { ru: "Вс", kk: "Жс" } satisfies Localized,
      weekdays: ["Sunday"],
      hours: "10:00–16:00",
    },
  ],
  // Точка на карте (заглушка: центр Алматы). Заменить на реальные координаты клиники.
  map: {
    embedSrc:
      "https://www.openstreetmap.org/export/embed.html?bbox=76.8797%2C43.2339%2C76.8997%2C43.2439&layer=mapnik&marker=43.2389%2C76.8897",
    routeHref: "https://yandex.kz/maps/?rtext=~43.2389%2C76.8897&rtt=auto",
  },
  socials: [
    { name: "Instagram", href: "https://instagram.com/" },
    { name: "Telegram", href: "https://t.me/" },
    { name: "WhatsApp", href: "https://wa.me/77781370787" },
  ],
} as const

// Пункты меню. Подписи - в src/messages/*.json (раздел nav).
export const navigation = [
  { key: "services", href: "/services" },
  { key: "doctors", href: "/doctors" },
  { key: "prices", href: "/prices" },
  { key: "reviews", href: "/reviews" },
  { key: "contacts", href: "/contacts" },
] as const

// Блок с формой записи на главной. Сюда ведёт кнопка "Записаться", если JavaScript ещё не загрузился.
export const bookingHref = "/#booking"
export const privacyHref = "/privacy"
