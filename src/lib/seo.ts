import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { clinicName } from "@/content/clinic"
import { type Locale, routing } from "@/i18n/routing"

import type { Clinic } from "./content"
import type { FaqItem } from "./content-schema"
import { siteUrl } from "./site"

const ogLocales: Record<Locale, string> = { ru: "ru_KZ", kk: "kk_KZ" }

// Полный адрес страницы. path - без языка: "" для главной, "/services" для услуг.
export const pageUrl = (locale: Locale, path: string) => `${siteUrl}/${locale}${path}`

// Адреса страницы на всех языках (hreflang). x-default - для тех, чьего языка на сайте нет.
export const languageUrls = (path: string): Record<string, string> => ({
  ...Object.fromEntries(routing.locales.map((locale) => [locale, pageUrl(locale, path)])),
  "x-default": pageUrl(routing.defaultLocale, path),
})

type PageMetadata = { path: string; title: string; description: string }

// Общие метаданные страницы: заголовок, описание, canonical, hreflang и карточка для соцсетей.
export async function pageMetadata({ path, title, description }: PageMetadata): Promise<Metadata> {
  const locale = (await getLocale()) as Locale
  const t = await getTranslations("meta")
  const url = pageUrl(locale, path)

  return {
    title,
    description,
    alternates: { canonical: url, languages: languageUrls(path) },
    openGraph: {
      type: "website",
      siteName: clinicName,
      locale: ogLocales[locale],
      alternateLocale: routing.locales.filter((item) => item !== locale).map((item) => ogLocales[item]),
      url,
      title,
      description,
      images: [{ url: `/images/og/${locale}.png`, width: 1200, height: 630, alt: t("title") }],
    },
    twitter: { card: "summary_large_image" },
  }
}

// Страницы клиники в соцсетях. Ссылка без имени страницы (https://instagram.com/) - заглушка,
// а wa.me - это номер для переписки, а не страница.
const profileUrls = (socials: Clinic["socials"]) =>
  socials
    .map(({ href }) => href)
    .filter((href) => {
      const { hostname, pathname } = new URL(href)
      return pathname !== "/" && hostname !== "wa.me"
    })

// Данные клиники для поисковиков. Рейтинг не указан, пока отзывы на сайте выдуманные (задача 15):
// за такое в разметке поисковики наказывают.
export const dentistJsonLd = (clinic: Clinic, locale: Locale, description: string) => ({
  "@context": "https://schema.org",
  "@type": "Dentist",
  "@id": `${siteUrl}/#clinic`,
  name: clinicName,
  description,
  url: pageUrl(locale, ""),
  image: `${siteUrl}/images/og/${locale}.png`,
  telephone: clinic.phone.href.replace("tel:", ""),
  email: clinic.email,
  address: {
    "@type": "PostalAddress",
    streetAddress: clinic.address[locale],
    addressLocality: clinic.city[locale],
    addressCountry: "KZ",
  },
  hasMap: clinic.map.routeHref,
  sameAs: profileUrls(clinic.socials),
  openingHoursSpecification: clinic.schedule.map(({ weekdays, opens, closes }) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: weekdays,
    opens,
    closes,
  })),
})

export const faqJsonLd = (items: FaqItem[], locale: Locale) => ({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: items.map((item) => ({
    "@type": "Question",
    name: item.question[locale],
    acceptedAnswer: { "@type": "Answer", text: item.answer[locale] },
  })),
})
