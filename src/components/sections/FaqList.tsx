import { getLocale } from "next-intl/server"

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { FaqItem } from "@/content/clinic"
import type { Locale } from "@/i18n/routing"

export async function FaqList({ items }: { items: FaqItem[] }) {
  const locale = (await getLocale()) as Locale

  return (
    <Accordion className="rounded-2xl bg-card px-6 shadow-soft ring-1 ring-border">
      {items.map((item) => (
        <AccordionItem key={item.question.ru} value={item.question.ru}>
          <AccordionTrigger className="text-lg">{item.question[locale]}</AccordionTrigger>
          <AccordionContent className="leading-relaxed">{item.answer[locale]}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}
