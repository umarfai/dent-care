import { Mail } from "lucide-react"
import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { SocialLinks } from "@/components/layout/SocialLinks"
import { BookingSection } from "@/components/sections/BookingSection"
import { Contacts } from "@/components/sections/Contacts"
import { PageHeader } from "@/components/sections/PageHeader"
import { JsonLd } from "@/components/seo/JsonLd"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { dentistJsonLd, pageMetadata } from "@/lib/seo"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.contacts")
  return pageMetadata({ path: "/contacts", title: t("metaTitle"), description: t("description") })
}

export default async function ContactsPage() {
  const t = await getTranslations("pages.contacts")
  const meta = await getTranslations("meta")
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <>
      <JsonLd data={dentistJsonLd(clinic, locale, meta("description"))} />
      <PageHeader title={t("title")} lead={t("lead")} />
      <Contacts />
      <BookingSection />
      <section aria-labelledby="write-title" className="py-16 md:py-24">
        <Container>
          <h2 id="write-title" className="text-2xl font-bold tracking-tight md:text-3xl">
            {t("write")}
          </h2>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <SocialLinks socials={clinic.socials} />
            <a
              href={`mailto:${clinic.email}`}
              aria-label={`${t("email")}: ${clinic.email}`}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              <Mail aria-hidden="true" />
              {clinic.email}
            </a>
          </div>
        </Container>
      </section>
    </>
  )
}
