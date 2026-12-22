import "server-only"

import { cacheLife, cacheTag } from "next/cache"

import type { Locale } from "@/i18n/routing"

import {
  type ClinicFields,
  type DoctorFields,
  type Localized,
  type PriceItem,
  type ReviewFields,
  type ServiceFields,
  weekdays,
} from "./content-schema"
import { formatPhone } from "./phone"
import { createSupabaseClient } from "./supabase"

// Метка кеша: после сохранения в админке страницы с ней собираются заново.
export const contentTag = "content"

export type Service = ServiceFields & {
  slug: string
  prices: PriceItem[]
  // Самая низкая цена услуги, не считая бесплатного. null - цены ещё не заполнены.
  priceFrom: number | null
}
export type Doctor = DoctorFields & { slug: string }
export type Review = ReviewFields & { id: string }
export type ServiceOption = { value: string; label: string }
export type DoctorOption = ServiceOption & { services: string[] }
export type Clinic = ReturnType<typeof toClinic>

const shortDays: Localized[] = [
  { ru: "Пн", kk: "Дс" },
  { ru: "Вт", kk: "Сс" },
  { ru: "Ср", kk: "Ср" },
  { ru: "Чт", kk: "Бс" },
  { ru: "Пт", kk: "Жм" },
  { ru: "Сб", kk: "Сб" },
  { ru: "Вс", kk: "Жс" },
]

// Monday, Tuesday, Wednesday, Friday -> "Пн–Ср, Пт"
const daysLabel = (days: ClinicFields["schedule"][number]["weekdays"], locale: Locale) => {
  const ranges: number[][] = []
  weekdays.forEach((day, index) => {
    if (!days.includes(day)) return
    const last = ranges.at(-1)
    if (last && last.at(-1) === index - 1) last.push(index)
    else ranges.push([index])
  })
  return ranges
    .map((range) => [...new Set([range[0], range[range.length - 1]])].map((day) => shortDays[day][locale]).join("–"))
    .join(", ")
}

const toClinic = ({ phone, latitude: lat, longitude: lon, schedule, ...rest }: ClinicFields) => {
  const box = [lon - 0.01, lat - 0.005, lon + 0.01, lat + 0.005].map((value) => Number(value.toFixed(6)))
  return {
    ...rest,
    phone: { display: formatPhone(phone.slice(2)), href: `tel:${phone}` },
    schedule: schedule.map((row) => ({
      ...row,
      days: { ru: daysLabel(row.weekdays, "ru"), kk: daysLabel(row.weekdays, "kk") },
      hours: `${row.opens}–${row.closes}`,
    })),
    map: {
      embedSrc: `https://www.openstreetmap.org/export/embed.html?bbox=${box.join("%2C")}&layer=mapnik&marker=${lat}%2C${lon}`,
      routeHref: `https://yandex.kz/maps/?rtext=~${lat}%2C${lon}&rtt=auto`,
    },
  }
}

// Фото из хранилища записано в базе именем файла, картинки самого сайта - адресом /images/...
export const photoUrl = (photo: string) =>
  photo.startsWith("/") ? photo : `${process.env.SUPABASE_URL}/storage/v1/object/public/content/${photo}`

// Всё, что показывает сайт, без скрытых услуг и врачей. Ошибку не прячем: если база недоступна,
// Next.js оставит посетителям прошлую версию страницы и через 30 секунд попробует снова.
export const getContent = async () => {
  "use cache"
  cacheTag(contentTag)
  // Раз в час данные сверяются с базой сами: так видны и правки в обход админки.
  cacheLife({ stale: 300, revalidate: 3600, expire: 60 * 60 * 24 * 365 })

  const supabase = createSupabaseClient()
  const [services, prices, doctors, reviews, clinic] = await Promise.all([
    supabase.from("services").select().eq("hidden", false).order("position").order("slug"),
    supabase.from("prices").select().order("position"),
    supabase.from("doctors").select().eq("hidden", false).order("position").order("slug"),
    supabase.from("reviews").select().order("date", { ascending: false }).order("id"),
    supabase.from("clinic").select().maybeSingle(),
  ])

  for (const { error, status } of [services, prices, doctors, reviews, clinic]) {
    if (!error) continue
    const message = `Контент не загружен, код ошибки: ${error.code || "нет"}, HTTP-статус: ${status}`
    // Next.js при обновлении страницы в фоне об ошибке молчит, поэтому пишем в журнал сами.
    console.error(message)
    throw new Error(message)
  }
  if (!clinic.data) throw new Error("В базе нет данных клиники. Загрузите начальные данные: npm run content:import")

  const allPrices = (prices.data ?? []) as (PriceItem & { service: string | null })[]
  const pricesOf = (service: string | null) => allPrices.filter((item) => item.service === service)

  return {
    services: ((services.data ?? []) as (ServiceFields & { slug: string })[]).map((service): Service => {
      const items = pricesOf(service.slug)
      const paid = items.map(({ price }) => price).filter((price) => price > 0)
      return {
        ...service,
        photo: photoUrl(service.photo),
        prices: items,
        priceFrom: paid.length > 0 ? Math.min(...paid) : null,
      }
    }),
    // Цены без услуги: консультация и диагностика.
    diagnostics: pricesOf(null) as PriceItem[],
    doctors: ((doctors.data ?? []) as Doctor[]).map((doctor) => ({ ...doctor, photo: photoUrl(doctor.photo) })),
    reviews: (reviews.data ?? []) as Review[],
    clinic: toClinic(clinic.data as ClinicFields),
  }
}

export const getService = async (slug: string) => (await getContent()).services.find((item) => item.slug === slug)

export const getDoctor = async (slug: string) => (await getContent()).doctors.find((item) => item.slug === slug)

// Список услуг для формы записи: в браузер уходят только slug и название.
export const getServiceOptions = async (locale: Locale): Promise<ServiceOption[]> =>
  (await getContent()).services.map(({ slug, title }) => ({ value: slug, label: title[locale] }))

// Врачи для формы записи: список зависит от выбранной услуги.
export const getDoctorOptions = async (locale: Locale): Promise<DoctorOption[]> =>
  (await getContent()).doctors.map(({ slug, name, services }) => ({ value: slug, label: name[locale], services }))

// Для generateStaticParams: пустой список Next.js не принимает, поэтому вместо него - несуществующая страница (404).
export const staticSlugs = (items: { slug: string }[]) =>
  items.length > 0 ? items.map(({ slug }) => ({ slug })) : [{ slug: "new" }]
