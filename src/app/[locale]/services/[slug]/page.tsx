import { Clock, Wallet } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { DoctorCard } from "@/components/sections/DoctorCard"
import { FaqList } from "@/components/sections/FaqList"
import { PageHeader } from "@/components/sections/PageHeader"
import { PriceTable } from "@/components/sections/PriceTable"
import { SectionHeading } from "@/components/sections/SectionHeading"
import { JsonLd } from "@/components/seo/JsonLd"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getContent, getService, staticSlugs } from "@/lib/content"
import { formatPrice } from "@/lib/format"
import { faqJsonLd, pageMetadata } from "@/lib/seo"
import { cn } from "@/lib/utils"

// Страница целиком статическая: для неизвестного slug сервер сразу отдаёт код 404.
export const ensureStatic = "navigation"

export async function generateStaticParams() {
  return staticSlugs((await getContent()).services)
}

export async function generateMetadata({ params }: PageProps<"/[locale]/services/[slug]">): Promise<Metadata> {
  const service = await getService((await params).slug)
  if (!service) {
    const t = await getTranslations("pages.notFound")
    return { title: t("title") }
  }

  const locale = (await getLocale()) as Locale
  const t = await getTranslations("pages.service")
  return pageMetadata({
    path: `/services/${service.slug}`,
    title: t("metaTitle", { title: service.title[locale] }),
    description:
      service.priceFrom === null
        ? service.short[locale]
        : t("metaDescription", { text: service.short[locale], price: formatPrice(service.priceFrom) }),
  })
}

export default async function ServicePage({ params }: PageProps<"/[locale]/services/[slug]">) {
  const service = await getService((await params).slug)
  if (!service) notFound()

  const t = await getTranslations()
  const locale = (await getLocale()) as Locale
  const { doctors } = await getContent()
  const title = service.title[locale]
  const team = doctors.filter((doctor) => doctor.services.includes(service.slug))

  return (
    <>
      {service.faq.length > 0 ? <JsonLd data={faqJsonLd(service.faq, locale)} /> : null}
      <PageHeader
        title={title}
        lead={service.short[locale]}
        parent={{ href: "/services", label: t("nav.services") }}
        aside={
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-lifted">
            <Image
              src={service.photo}
              alt={t("pages.service.photoAlt", { title })}
              fill
              loading="eager"
              sizes="(min-width: 1024px) 500px, 100vw"
              className="object-cover"
            />
          </div>
        }
      >
        <dl className="flex flex-wrap gap-x-10 gap-y-4">
          {service.priceFrom === null ? null : (
            <div className="flex gap-3">
              <Wallet className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
              <div>
                <dt className="text-sm text-muted-foreground">{t("pages.service.price")}</dt>
                <dd className="text-lg font-bold text-primary">
                  {t("home.services.from", { price: formatPrice(service.priceFrom) })}
                </dd>
              </div>
            </div>
          )}
          <div className="flex gap-3">
            <Clock className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
            <div>
              <dt className="text-sm text-muted-foreground">{t("pages.service.duration")}</dt>
              <dd className="text-lg font-bold">{service.duration[locale]}</dd>
            </div>
          </div>
        </dl>
        <BookingButton service={service.slug} className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          {t("common.book")}
        </BookingButton>
      </PageHeader>

      <section aria-labelledby="about-title" className="py-12 md:py-16">
        <Container>
          <h2 id="about-title" className="text-3xl font-bold tracking-tight md:text-4xl">
            {t("pages.service.about")}
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed">{service.about[locale]}</p>
        </Container>
      </section>

      {service.steps.length > 0 ? (
        <section aria-labelledby="steps-title" className="bg-surface py-12 md:py-16">
          <Container>
            <SectionHeading id="steps-title" title={t("pages.service.steps")} />
            <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {service.steps.map((step, index) => (
                <li key={index} className="flex flex-col gap-3 rounded-2xl bg-card p-6 shadow-soft ring-1 ring-border">
                  <span
                    aria-hidden="true"
                    className="flex size-10 items-center justify-center rounded-full bg-secondary font-bold text-primary"
                  >
                    {index + 1}
                  </span>
                  <h3 className="text-lg font-semibold">{step.title[locale]}</h3>
                  <p className="text-muted-foreground">{step.text[locale]}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {service.prices.length > 0 ? (
        <section aria-labelledby="prices-title" className="py-12 md:py-16">
          <Container>
            <SectionHeading
              id="prices-title"
              title={t("pages.service.prices")}
              lead={t("pages.prices.lead")}
              action={
                <Link href="/prices" className={cn(buttonVariants({ variant: "outline" }))}>
                  {t("pages.service.allPrices")}
                </Link>
              }
            />
            <PriceTable items={service.prices} labelledBy="prices-title" />
          </Container>
        </section>
      ) : null}

      {team.length > 0 ? (
        <section aria-labelledby="team-title" className="pb-12 md:pb-16">
          <Container>
            <SectionHeading id="team-title" title={t("pages.service.doctors")} />
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
              {team.map((doctor) => (
                <li key={doctor.slug}>
                  <DoctorCard doctor={doctor} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {service.faq.length > 0 ? (
        <section aria-labelledby="faq-title" className="mb-16 bg-surface py-12 md:mb-24 md:py-16">
          <Container>
            <SectionHeading id="faq-title" title={t("pages.service.faq")} />
            <FaqList items={service.faq} />
          </Container>
        </section>
      ) : null}

      <BookingCta service={service.slug} />
    </>
  )
}
