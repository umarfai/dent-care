import type { MetadataRoute } from "next"

import { navigation, privacyHref } from "@/content/clinic"
import { routing } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { languageUrls, pageUrl } from "@/lib/seo"

// Новая услуга или врач попадают в карту сайта сами. Новый раздел - через меню (navigation) или строкой здесь.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { services, doctors } = await getContent()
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
