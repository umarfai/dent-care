import { getLocale, getTranslations } from "next-intl/server"
import type { ReactNode } from "react"

import { Container } from "@/components/layout/Container"
import { cases } from "@/content/home"
import type { Locale } from "@/i18n/routing"

import { CompareSlider } from "./CompareSlider"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

const creditLink = (href: string | undefined, text: ReactNode) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
    {text}
  </a>
)

export async function BeforeAfter() {
  if (cases.length === 0) return null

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
                    <figcaption>
                      <span className="font-semibold">{title}</span>
                      {item.credit ? (
                        <span className="block text-sm text-muted-foreground">
                          {t.rich("credit", {
                            author: item.credit.author,
                            license: item.credit.license,
                            source: (chunks) => creditLink(item.credit?.href, chunks),
                            terms: (chunks) => creditLink(item.credit?.licenseHref, chunks),
                          })}
                        </span>
                      ) : null}
                    </figcaption>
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
