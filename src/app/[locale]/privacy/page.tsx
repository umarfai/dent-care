import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/sections/PageHeader"
import { getPrivacySections, privacyUpdated } from "@/content/privacy"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { formatDate } from "@/lib/format"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.privacy")
  return pageMetadata({ path: "/privacy", title: t("title"), description: t("description") })
}

export default async function PrivacyPage() {
  const t = await getTranslations("pages.privacy")
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")}>
        <p className="text-sm text-muted-foreground">
          {t("updated", { date: formatDate(privacyUpdated, locale) })}
        </p>
      </PageHeader>
      <Container className="py-12 md:py-16">
        <div className="flex max-w-3xl flex-col gap-10">
          {getPrivacySections(clinic).map((section) => (
            <section key={section.title.ru} className="flex flex-col gap-3">
              <h2 className="text-2xl font-bold tracking-tight">{section.title[locale]}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.ru} className="leading-relaxed">
                  {paragraph[locale]}
                </p>
              ))}
            </section>
          ))}
        </div>
      </Container>
    </>
  )
}
