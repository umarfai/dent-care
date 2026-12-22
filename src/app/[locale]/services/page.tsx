import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { PageHeader } from "@/components/sections/PageHeader"
import { ServiceGrid } from "@/components/sections/ServiceGrid"
import { services } from "@/content/services"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.services")
  return { title: t("title"), description: t("description") }
}

export default async function ServicesPage() {
  const t = await getTranslations("pages.services")

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <Container className="py-12 md:py-16">
        <ServiceGrid items={services} />
      </Container>
      <BookingCta />
    </>
  )
}
