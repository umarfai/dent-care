import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { cases } from "@/content/home"
import type { Locale } from "@/i18n/routing"

import { CompareSlider } from "./CompareSlider"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function BeforeAfter() {
  const t = await getTranslations("home.beforeAfter")
  const locale = (await getLocale()) as Locale

  return (
    <section aria-labelledby="before-after-title" className="bg-surface py-16 md:py-24">
      <Container>
        <SectionHeading id="before-after-title" title={t("title")} lead={t("lead")} />

        <ul className="grid gap-8 md:grid-cols-2">
          {cases.map((item, index) => {
            const title = item.title[locale]
            return (
              <li key={item.before}>
                <Reveal delay={index * 0.08}>
                  <figure className="flex flex-col gap-3">
                    <CompareSlider
                      before={item.before}
                      after={item.after}
                      beforeAlt={t("beforeAlt", { title })}
                      afterAlt={t("afterAlt", { title })}
                      beforeLabel={t("before")}
                      afterLabel={t("after")}
                      sliderLabel={t("sliderLabel", { title })}
                    />
                    <figcaption className="font-semibold">{title}</figcaption>
                  </figure>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
