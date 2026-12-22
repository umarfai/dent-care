// Название клиники и меню. Телефон, адрес, график и соцсети - в базе, меняются в /admin (src/lib/content.ts).
export const clinicName = "Dent Care"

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
export const cabinetHref = "/cabinet"
