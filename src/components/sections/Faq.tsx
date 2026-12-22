import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { faq } from "@/content/home"
import type { Locale } from "@/i18n/routing"

import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function Faq() {
  const t = await getTranslations("home.faq")
  const locale = (await getLocale()) as Locale

  return (
    <section aria-labelledby="faq-title" className="bg-surface py-16 md:py-24">
      <Container className="grid gap-4 lg:grid-cols-[1fr_1.5fr] lg:gap-16">
        <SectionHeading id="faq-title" title={t("title")} lead={t("lead")} className="md:block" />

        <Reveal>
          <Accordion className="rounded-2xl bg-card px-6 shadow-soft ring-1 ring-border">
            {faq.map((item) => (
              <AccordionItem key={item.question.ru} value={item.question.ru}>
                <AccordionTrigger className="text-lg">{item.question[locale]}</AccordionTrigger>
                <AccordionContent className="leading-relaxed">{item.answer[locale]}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </Container>
    </section>
  )
}
