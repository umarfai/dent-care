import { z } from "zod"

import { bookingTimes } from "@/content/booking"

import { toE164 } from "./phone"

// slot - точное время в календаре, callback - «перезвоните мне».
export const bookingModes = ["slot", "callback"] as const

const timeValues = bookingTimes.map((time) => time.value)

// Общая схема формы записи: в браузере - для подсказок, на сервере - настоящая проверка.
// Тексты ошибок - в src/messages (booking.errors), здесь только ключи.
const fields = z.object({
  mode: z.enum(bookingModes),
  // Невидимые символы (\p{C}) убираем: ими можно подделать вид текста в уведомлении.
  name: z
    .string()
    .max(100, "nameLong")
    .transform((value) => value.replace(/\s+/g, " ").replace(/\p{C}/gu, "").trim())
    .pipe(z.string().min(2, "name")),
  // Первая цифра после +7 не бывает 0, 1, 2 и 8: ловим "8700..." без последней цифры.
  phone: z
    .string()
    .max(30, "phone")
    .transform(toE164)
    .pipe(z.string().regex(/^\+7[3-79]\d{9}$/, "phone")),
  service: z.union([z.literal(""), z.string().regex(/^[a-z0-9-]{1,50}$/)]),
  time: z.union([z.literal(""), z.enum(timeValues)]),
  // Пусто - любой врач.
  doctor: z.union([z.literal(""), z.string().regex(/^[a-z0-9-]{1,50}$/)]),
  // Дата и время по часам клиники: 2026-12-25T10:00
  slot: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)]),
  consent: z.boolean().refine((value) => value, "consent"),
  // Ловушка для ботов: люди это поле не видят.
  website: z.string().max(500),
})

// Имя и телефон проверяет и ручная запись в админке.
export const contactSchema = fields.pick({ name: true, phone: true })

// when: показываем эти ошибки сразу, вместе с ошибками имени и телефона.
export const bookingSchema = fields
  .refine(({ mode, service }) => mode !== "slot" || service, { path: ["service"], error: "service", when: () => true })
  .refine(({ mode, slot }) => mode !== "slot" || slot, { path: ["slot"], error: "slot", when: () => true })

export type BookingInput = z.input<typeof bookingSchema>
export type BookingData = z.output<typeof bookingSchema>
