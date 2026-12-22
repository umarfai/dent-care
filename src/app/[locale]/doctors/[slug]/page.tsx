import { GraduationCap } from "lucide-react"
import type { Metadata } from "next"
import Image from "next/image"
import { notFound } from "next/navigation"
import { getLocale, getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { PageHeader } from "@/components/sections/PageHeader"
import { SectionHeading } from "@/components/sections/SectionHeading"
import { ServiceGrid } from "@/components/sections/ServiceGrid"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/i18n/routing"
import { getContent, getDoctor, staticSlugs } from "@/lib/content"
import { pageMetadata } from "@/lib/seo"
import { cn } from "@/lib/utils"

// Страница целиком статическая: для неизвестного slug сервер сразу отдаёт код 404.
export const ensureStatic = "navigation"

export async function generateStaticParams() {
  return staticSlugs((await getContent()).doctors)
}

export async function generateMetadata({ params }: PageProps<"/[locale]/doctors/[slug]">): Promise<Metadata> {
  const doctor = await getDoctor((await params).slug)
  if (!doctor) {
    const t = await getTranslations("pages.notFound")
    return { title: t("title") }
  }

  const locale = (await getLocale()) as Locale
  return pageMetadata({
    path: `/doctors/${doctor.slug}`,
    title: `${doctor.name[locale]}, ${doctor.role[locale].toLowerCase()}`,
    description: doctor.about[locale],
  })
}

export default async function DoctorPage({ params }: PageProps<"/[locale]/doctors/[slug]">) {
  const doctor = await getDoctor((await params).slug)
  if (!doctor) notFound()

  const t = await getTranslations()
  const locale = (await getLocale()) as Locale
  const { services } = await getContent()
  const name = doctor.name[locale]
  const doctorServices = services.filter((service) => doctor.services.includes(service.slug))

  return (
    <>
      <PageHeader
        title={name}
        lead={doctor.role[locale]}
        parent={{ href: "/doctors", label: t("nav.doctors") }}
        aside={
          <div className="relative aspect-[4/5] w-full max-w-sm overflow-hidden rounded-3xl bg-secondary shadow-lifted lg:justify-self-end">
            <Image
              src={doctor.photo}
              alt={t("home.doctors.photoAlt", { name })}
              fill
              loading="eager"
              sizes="384px"
              className="object-cover"
            />
          </div>
        }
      >
        <Badge variant="secondary">{t("home.doctors.experience", { years: doctor.experience })}</Badge>
        <BookingButton className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          {t("common.book")}
        </BookingButton>
      </PageHeader>

      <Container className="grid gap-10 py-12 md:py-16 lg:grid-cols-2 lg:gap-16">
        <section aria-labelledby="about-title">
          <h2 id="about-title" className="text-3xl font-bold tracking-tight">
            {t("pages.doctor.about")}
          </h2>
          <p className="mt-5 text-lg leading-relaxed">{doctor.about[locale]}</p>
        </section>
        <section aria-labelledby="education-title">
          <h2 id="education-title" className="text-3xl font-bold tracking-tight">
            {t("pages.doctor.education")}
          </h2>
          <ul className="mt-5 flex flex-col gap-4">
            {doctor.education.map((item, index) => (
              <li key={index} className="flex gap-3">
                <GraduationCap className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{item.title[locale]}</p>
                  <p className="text-sm text-muted-foreground">{item.year}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </Container>

      <section aria-labelledby="services-title" className="pb-16 md:pb-24">
        <Container>
          <SectionHeading id="services-title" title={t("pages.doctor.services")} />
          <ServiceGrid items={doctorServices} />
        </Container>
      </section>

      <BookingCta />
    </>
  )
}
