import { z } from "zod"

import type { Locale } from "@/i18n/routing"

import { toE164 } from "./phone"

// Контент из базы: проверка при сохранении в админке и типы для сайта.
// Те же ограничения стоят в самой базе (supabase/migrations/20261222030000_content.sql).

export type Localized = Record<Locale, string>
export type FaqItem = { question: Localized; answer: Localized }

export const serviceIconNames = [
  "drill",
  "sparkles",
  "sun",
  "syringe",
  "gem",
  "layers",
  "crown",
  "shield-check",
  "baby",
  "smile",
  "stethoscope",
  "heart-pulse",
] as const

export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const

// Больше картинка не нужна, а запрос к серверу ограничен 1 МБ. Браузер уменьшает фото сам (PhotoField).
export const photoMaxBytes = 900_000

const maxItems = 20

// Невидимые символы убираем, переносы строк оставляем.
const text = (max: number) =>
  z
    .string()
    .max(max)
    .transform((value) => value.replace(/[^\P{C}\n]/gu, "").trim())
    .pipe(z.string().min(1))

const localized = (max: number) => z.object({ ru: text(max), kk: text(max) })
const position = z.number().int().min(0).max(10_000)
const photo = z.string().regex(/^(\/images\/[a-z0-9/_-]+\.(svg|png|jpg|webp|avif)|[0-9a-f-]{36}\.jpg)$/)

// new - адрес страницы добавления в админке, услугой или врачом он быть не может.
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9-]{1,50}$/)
  .refine((value) => value !== "new")

export const serviceSchema = z.object({
  position,
  hidden: z.boolean(),
  icon: z.enum(serviceIconNames),
  title: localized(100),
  short: localized(300),
  duration: localized(100),
  // Сколько времени занимает приём в календаре. duration - текст для посетителей.
  minutes: z.number().int().min(10).max(480).multipleOf(5),
  about: localized(3000),
  photo,
  steps: z.array(z.object({ title: localized(1000), text: localized(1000) })).max(maxItems),
  faq: z.array(z.object({ question: localized(2000), answer: localized(2000) })).max(maxItems),
})

export const priceItemSchema = z.object({
  id: z.uuid(),
  name: localized(200),
  // 0 - бесплатно
  price: z.number().int().min(0).max(100_000_000),
  // true - цена "от", точную назовёт врач
  is_from: z.boolean(),
})
export const priceListSchema = z.array(priceItemSchema).max(50)

export const doctorSchema = z.object({
  position,
  hidden: z.boolean(),
  name: localized(100),
  role: localized(100),
  experience: z.number().int().min(0).max(70),
  photo,
  about: localized(3000),
  education: z.array(z.object({ year: z.string().regex(/^\d{4}$/), title: localized(300) })).max(maxItems),
  // slug услуг
  services: z.array(slugSchema).max(100),
})

export const reviewSchema = z.object({
  name: text(100),
  rating: z.number().int().min(1).max(5),
  date: z.iso.date(),
  text: localized(2000),
})

export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)

export const clinicSchema = z.object({
  phone: z
    .string()
    .max(30)
    .transform(toE164)
    .pipe(z.string().regex(/^\+7\d{10}$/)),
  email: z.email().max(200),
  city: localized(100),
  address: localized(300),
  schedule: z.array(z.object({ weekdays: z.array(z.enum(weekdays)).min(1).max(7), opens: timeSchema, closes: timeSchema })).max(7),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  socials: z.array(z.object({ name: text(50), href: z.url({ protocol: /^https$/ }).max(300) })).max(10),
})

export type ServiceFields = z.infer<typeof serviceSchema>
export type PriceItem = z.infer<typeof priceItemSchema>
export type DoctorFields = z.infer<typeof doctorSchema>
export type ReviewFields = z.infer<typeof reviewSchema>
export type ClinicFields = z.infer<typeof clinicSchema>
