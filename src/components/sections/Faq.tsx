import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { faq } from "@/content/home"

import { FaqList } from "./FaqList"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function Faq() {
  const t = await getTranslations("home.faq")

  return (
    <section aria-labelledby="faq-title" className="bg-surface py-16 md:py-24">
      <Container className="grid gap-4 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <SectionHeading id="faq-title" title={t("title")} lead={t("lead")} className="md:block" />

        <Reveal>
          <FaqList items={faq} />
        </Reveal>
      </Container>
    </section>
  )
}
