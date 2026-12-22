// Прайс по категориям. Цены - заглушки, уточнить у заказчика.
// Самая низкая цена категории должна совпадать с priceFrom услуги в services.ts.
import type { Localized } from "./clinic"
import { services } from "./services"

export type PriceItem = {
  name: Localized
  // 0 - бесплатно
  price: number
  // true - цена "от", точную назовёт врач
  from?: boolean
}

export type PriceGroup = {
  id: string
  title: Localized
  // slug услуги, если у категории есть своя страница
  service?: string
  items: PriceItem[]
}

const itemsByService: Record<string, PriceItem[]> = {
  caries: [
    { name: { ru: "Лечение кариеса, одна поверхность", kk: "Тісжегіні емдеу, бір беті" }, price: 15000 },
    { name: { ru: "Лечение глубокого кариеса", kk: "Терең тісжегіні емдеу" }, price: 22000, from: true },
    { name: { ru: "Лечение каналов, один канал", kk: "Түбір өзегін емдеу, бір өзек" }, price: 28000, from: true },
  ],
  hygiene: [
    { name: { ru: "Чистка ультразвуком", kk: "Ультрадыбыспен тазалау" }, price: 18000 },
    { name: { ru: "Комплексная чистка с полировкой", kk: "Жылтыратумен кешенді тазалау" }, price: 25000 },
  ],
  whitening: [
    { name: { ru: "Домашнее отбеливание с каппами", kk: "Каппамен үйде ағарту" }, price: 60000 },
    { name: { ru: "Отбеливание в клинике, 1 визит", kk: "Клиникада ағарту, 1 келу" }, price: 90000 },
  ],
  implants: [
    { name: { ru: "Установка импланта", kk: "Имплант орнату" }, price: 250000, from: true },
    { name: { ru: "Имплант с коронкой под ключ", kk: "Қаптамасымен толық имплант" }, price: 380000, from: true },
  ],
  veneers: [
    { name: { ru: "Керамический винир, один зуб", kk: "Керамикалық винир, бір тіс" }, price: 120000, from: true },
  ],
  orthodontics: [
    { name: { ru: "Металлические брекеты, полный курс", kk: "Металл брекет, толық курс" }, price: 350000, from: true },
    { name: { ru: "Керамические брекеты, полный курс", kk: "Керамикалық брекет, толық курс" }, price: 480000, from: true },
    { name: { ru: "Элайнеры, полный курс", kk: "Элайнер, толық курс" }, price: 700000, from: true },
  ],
  prosthetics: [
    { name: { ru: "Металлокерамическая коронка", kk: "Металлокерамикалық қаптама" }, price: 80000 },
    { name: { ru: "Коронка из диоксида циркония", kk: "Цирконий диоксидінен қаптама" }, price: 120000 },
    { name: { ru: "Мост из трёх коронок", kk: "Үш қаптамадан тұратын көпір" }, price: 240000, from: true },
  ],
  extraction: [
    { name: { ru: "Простое удаление зуба", kk: "Тісті қарапайым жұлу" }, price: 12000 },
    { name: { ru: "Сложное удаление", kk: "Күрделі жұлу" }, price: 25000, from: true },
    { name: { ru: "Удаление зуба мудрости", kk: "Ақыл тісін жұлу" }, price: 35000, from: true },
  ],
  kids: [
    { name: { ru: "Лечение кариеса молочного зуба", kk: "Сүт тісінің тісжегісін емдеу" }, price: 12000, from: true },
    { name: { ru: "Удаление молочного зуба", kk: "Сүт тісін жұлу" }, price: 10000 },
    { name: { ru: "Детская чистка зубов", kk: "Балалардың тісін тазалау" }, price: 12000 },
  ],
}

export const priceGroups: PriceGroup[] = [
  {
    id: "diagnostics",
    title: { ru: "Консультация и диагностика", kk: "Кеңес және диагностика" },
    items: [
      { name: { ru: "Консультация при записи через сайт", kk: "Сайт арқылы жазылғандағы кеңес" }, price: 0 },
      { name: { ru: "Прицельный снимок зуба", kk: "Тістің нысаналы суреті" }, price: 3000 },
      { name: { ru: "Компьютерная томография", kk: "Компьютерлік томография" }, price: 15000 },
    ],
  },
  ...services.map((service) => ({
    id: service.slug,
    title: service.title,
    service: service.slug,
    items: itemsByService[service.slug] ?? [],
  })),
]

export const getServicePrices = (slug: string) => itemsByService[slug] ?? []
