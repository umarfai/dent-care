import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { advantages } from "@/content/home"
import type { Locale } from "@/i18n/routing"

import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function Advantages() {
  const t = await getTranslations("home.advantages")
  const locale = (await getLocale()) as Locale

  return (
    <section aria-labelledby="advantages-title" className="bg-surface py-16 md:py-24">
      <Container>
        <SectionHeading id="advantages-title" title={t("title")} lead={t("lead")} />

        <ul className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map((item, index) => {
            const Icon = item.icon
            return (
              <li key={item.title.ru}>
                <Reveal delay={(index % 3) * 0.06} className="flex gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-background text-brand shadow-soft">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-lg font-semibold">{item.title[locale]}</h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{item.text[locale]}</p>
                  </div>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
