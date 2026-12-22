import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { DoctorCard } from "@/components/sections/DoctorCard"
import { PageHeader } from "@/components/sections/PageHeader"
import { getContent } from "@/lib/content"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.doctors")
  return pageMetadata({ path: "/doctors", title: t("metaTitle"), description: t("description") })
}

export default async function DoctorsPage() {
  const t = await getTranslations("pages.doctors")
  const { doctors } = await getContent()

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <Container className="py-12 md:py-16">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {doctors.map((doctor) => (
            <li key={doctor.slug}>
              <DoctorCard doctor={doctor} />
            </li>
          ))}
        </ul>
      </Container>
      <BookingCta />
    </>
  )
}
