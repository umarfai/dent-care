import { z } from "zod"

import { bookingTimes } from "@/content/booking"

import { toE164 } from "./phone"

const timeValues = bookingTimes.map((time) => time.value)

// Общая схема формы записи: в браузере - для подсказок, на сервере - настоящая проверка.
// Тексты ошибок - в src/messages (booking.errors), здесь только ключи.
export const bookingSchema = z.object({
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
  consent: z.boolean().refine((value) => value, "consent"),
  // Ловушка для ботов: люди это поле не видят.
  website: z.string().max(500),
})

export type BookingInput = z.input<typeof bookingSchema>
export type BookingData = z.output<typeof bookingSchema>
