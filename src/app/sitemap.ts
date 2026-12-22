import type { MetadataRoute } from "next"

import { navigation, privacyHref } from "@/content/clinic"
import { doctors } from "@/content/doctors"
import { services } from "@/content/services"
import { routing } from "@/i18n/routing"
import { languageUrls, pageUrl } from "@/lib/seo"

// Новая услуга или врач попадают в карту сайта сами. Новый раздел - через меню (navigation) или строкой здесь.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    ...navigation.map(({ href }) => href),
    ...services.map(({ slug }) => `/services/${slug}`),
    ...doctors.map(({ slug }) => `/doctors/${slug}`),
    privacyHref,
  ]

  return paths.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: pageUrl(locale, path),
      alternates: { languages: languageUrls(path) },
    }))
  )
}
