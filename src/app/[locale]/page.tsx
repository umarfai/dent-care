import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { Advantages } from "@/components/sections/Advantages"
import { BeforeAfter } from "@/components/sections/BeforeAfter"
import { BookingSection } from "@/components/sections/BookingSection"
import { Contacts } from "@/components/sections/Contacts"
import { Doctors } from "@/components/sections/Doctors"
import { Faq } from "@/components/sections/Faq"
import { Hero } from "@/components/sections/Hero"
import { Reviews } from "@/components/sections/Reviews"
import { Services } from "@/components/sections/Services"
import { JsonLd } from "@/components/seo/JsonLd"
import { faq } from "@/content/home"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { dentistJsonLd, faqJsonLd, pageMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta")
  const title = t("title")
  const metadata = await pageMetadata({ path: "", title, description: t("description") })
  // В заголовке главной уже есть название клиники, второй раз его не добавляем.
  return { ...metadata, title: { absolute: title } }
}

export default async function HomePage() {
  const t = await getTranslations("meta")
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <>
      <JsonLd data={dentistJsonLd(clinic, locale, t("description"))} />
      <JsonLd data={faqJsonLd(faq, locale)} />
      <Hero />
      <Services />
      <Advantages />
      <Doctors />
      <BeforeAfter />
      <Reviews />
      <Faq />
      <BookingSection />
      <Contacts />
    </>
  )
}
