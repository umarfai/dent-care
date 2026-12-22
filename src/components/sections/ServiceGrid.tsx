import { ArrowRight, Clock } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import type { Service } from "@/lib/content"
import { formatPrice } from "@/lib/format"

import { Reveal } from "./Reveal"
import { serviceIcons } from "./service-icons"

// Сетка карточек услуг: на главной, в /services и на странице врача.
export async function ServiceGrid({ items }: { items: Service[] }) {
  const t = await getTranslations("home.services")
  const locale = (await getLocale()) as Locale

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
      {items.map((service, index) => {
        const Icon = serviceIcons[service.icon]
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
                    {service.priceFrom === null ? null : t("from", { price: formatPrice(service.priceFrom) })}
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
  )
}
