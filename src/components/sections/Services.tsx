import { ArrowRight, Clock } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { currency, services } from "@/content/services"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function Services() {
  const t = await getTranslations("home.services")
  const locale = (await getLocale()) as Locale
  const formatPrice = (value: number) =>
    `${new Intl.NumberFormat("ru-RU").format(value)} ${currency}`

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

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {services.map((service, index) => {
            const Icon = service.icon
            return (
              <li key={service.slug}>
                <Reveal delay={(index % 3) * 0.06} className="h-full">
                  <Link
                    href={`/services/${service.slug}`}
                    className="group flex h-full flex-col gap-4 rounded-2xl bg-card p-6 shadow-soft ring-1 ring-border outline-none transition-shadow hover:shadow-lifted focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span className="flex flex-col gap-2">
                      <span className="text-xl font-semibold">{service.title[locale]}</span>
                      <span className="leading-relaxed text-muted-foreground">{service.short[locale]}</span>
                    </span>
                    <span className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                      <span className="text-lg font-bold text-primary">
                        {t("from", { price: formatPrice(service.priceFrom) })}
                      </span>
                      <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="size-4" aria-hidden="true" />
                        {service.duration[locale]}
                      </span>
                    </span>
                    <span className="flex items-center gap-1.5 font-semibold text-primary">
                      {t("more")}
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </Reveal>
              </li>
            )
          })}
        </ul>
      </Container>
    </section>
  )
}
