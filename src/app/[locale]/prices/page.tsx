import { ArrowRight } from "lucide-react"
import type { Metadata } from "next"
import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { PageHeader } from "@/components/sections/PageHeader"
import { PriceTable } from "@/components/sections/PriceTable"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.prices")
  return pageMetadata({ path: "/prices", title: t("metaTitle"), description: t("description") })
}

export default async function PricesPage() {
  const t = await getTranslations("pages.prices")
  const locale = (await getLocale()) as Locale
  const { services, diagnostics } = await getContent()
  const priceGroups = [
    { id: "diagnostics", title: t("diagnostics"), service: null, items: diagnostics },
    ...services.map(({ slug, title, prices }) => ({ id: slug, title: title[locale], service: slug, items: prices })),
  ].filter(({ items }) => items.length > 0)

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")}>
        <nav aria-label={t("categories")}>
          <ul className="flex flex-wrap gap-2">
            {priceGroups.map((group) => (
              <li key={group.id}>
                <a
                  href={`#${group.id}`}
                  className="inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {group.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </PageHeader>

      <Container className="flex flex-col gap-10 py-12 md:gap-14 md:py-16">
        {priceGroups.map((group) => (
          <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="scroll-mt-24">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4">
              <h2 id={`${group.id}-title`} className="text-2xl font-bold tracking-tight">
                {group.title}
              </h2>
              {group.service ? (
                <Link
                  href={`/services/${group.service}`}
                  aria-label={`${t("more")}: ${group.title}`}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-md font-semibold text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {t("more")}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
            <PriceTable items={group.items} labelledBy={`${group.id}-title`} />
          </section>
        ))}
      </Container>
      <BookingCta />
    </>
  )
}
