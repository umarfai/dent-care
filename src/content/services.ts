// Услуги клиники. Цены и сроки - заглушки (docs/spec/content.md), уточнить у заказчика.
// Этапы, FAQ и фото для страницы услуги добавятся в задаче 05.
import {
  Baby,
  Crown,
  Drill,
  Gem,
  Layers,
  type LucideIcon,
  ShieldCheck,
  Sparkles,
  Sun,
  Syringe,
} from "lucide-react"

import type { Localized } from "./clinic"

export type Service = {
  slug: string
  icon: LucideIcon
  title: Localized
  short: Localized
  priceFrom: number
  duration: Localized
}

export const currency = "₸"

export const services: Service[] = [
  {
    slug: "caries",
    icon: Drill,
    title: { ru: "Лечение кариеса", kk: "Тісжегіні емдеу" },
    short: {
      ru: "Вылечим зуб за один визит под современной анестезией.",
      kk: "Заманауи жансыздандырумен тісті бір келуде емдейміз.",
    },
    priceFrom: 15000,
    duration: { ru: "от 40 минут", kk: "40 минуттан" },
  },
  {
    slug: "hygiene",
    icon: Sparkles,
    title: { ru: "Чистка и гигиена", kk: "Тазалау және гигиена" },
    short: {
      ru: "Уберём камень и налёт, зубы станут гладкими и светлее.",
      kk: "Тас пен қақты кетіреміз, тістер тегіс әрі ашық болады.",
    },
    priceFrom: 18000,
    duration: { ru: "около 1 часа", kk: "шамамен 1 сағат" },
  },
  {
    slug: "whitening",
    icon: Sun,
    title: { ru: "Отбеливание", kk: "Ағарту" },
    short: {
      ru: "Безопасно осветлим эмаль на несколько тонов за один визит.",
      kk: "Кіреукені бір келуде бірнеше тонға қауіпсіз ағартамыз.",
    },
    priceFrom: 60000,
    duration: { ru: "около 1,5 часа", kk: "шамамен 1,5 сағат" },
  },
  {
    slug: "implants",
    icon: Syringe,
    title: { ru: "Имплантация", kk: "Импланттау" },
    short: {
      ru: "Вернём утраченный зуб: надёжно и на долгие годы.",
      kk: "Жоғалған тісті сенімді әрі ұзақ жылдарға қалпына келтіреміз.",
    },
    priceFrom: 250000,
    duration: { ru: "от 3 месяцев", kk: "3 айдан" },
  },
  {
    slug: "veneers",
    icon: Gem,
    title: { ru: "Виниры", kk: "Винирлер" },
    short: {
      ru: "Ровная белая улыбка без долгого лечения.",
      kk: "Ұзақ емсіз тегіс әрі ақ күлкі.",
    },
    priceFrom: 120000,
    duration: { ru: "2–3 визита", kk: "2–3 келу" },
  },
  {
    slug: "orthodontics",
    icon: Layers,
    title: { ru: "Брекеты и элайнеры", kk: "Брекеттер және элайнерлер" },
    short: {
      ru: "Выровняем зубы в любом возрасте, подберём удобную систему.",
      kk: "Кез келген жаста тістерді түзетеміз, ыңғайлы жүйені таңдаймыз.",
    },
    priceFrom: 350000,
    duration: { ru: "от 12 месяцев", kk: "12 айдан" },
  },
  {
    slug: "prosthetics",
    icon: Crown,
    title: { ru: "Протезирование", kk: "Протездеу" },
    short: {
      ru: "Коронки и мосты, которые выглядят как свои зубы.",
      kk: "Өз тісіңіздей көрінетін қаптамалар мен көпірлер.",
    },
    priceFrom: 80000,
    duration: { ru: "2–4 визита", kk: "2–4 келу" },
  },
  {
    slug: "extraction",
    icon: ShieldCheck,
    title: { ru: "Удаление зубов", kk: "Тіс жұлу" },
    short: {
      ru: "Бережно удалим даже сложный зуб мудрости.",
      kk: "Күрделі ақыл тісін де абайлап жұламыз.",
    },
    priceFrom: 12000,
    duration: { ru: "от 30 минут", kk: "30 минуттан" },
  },
  {
    slug: "kids",
    icon: Baby,
    title: { ru: "Детская стоматология", kk: "Балалар стоматологиясы" },
    short: {
      ru: "Лечим детей спокойно и без страха, в игровой форме.",
      kk: "Балаларды ойын түрінде, қорқынышсыз емдейміз.",
    },
    priceFrom: 10000,
    duration: { ru: "от 30 минут", kk: "30 минуттан" },
  },
]
