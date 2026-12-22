import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { SectionHeading } from "./SectionHeading"
import { ServiceGrid } from "./ServiceGrid"

export async function Services() {
  const t = await getTranslations("home.services")
  const { services } = await getContent()

  return (
    <section id="services" aria-labelledby="services-title" className="scroll-mt-24 py-16 md:py-24">
      <Container>
        <SectionHeading
          id="services-title"
          title={t("title")}
          lead={t("lead")}
          action={
            <Link href="/services" className={cn(buttonVariants({ variant: "outline" }))}>
              {t("all")}
            </Link>
          }
        />

        <ServiceGrid items={services} />
      </Container>
    </section>
  )
}
