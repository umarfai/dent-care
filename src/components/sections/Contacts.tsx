import { Clock, MapPin, Phone, Route } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

export async function Contacts() {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <section id="contacts" aria-labelledby="contacts-title" className="scroll-mt-24 py-16 md:py-24">
      <Container>
        <SectionHeading id="contacts-title" title={t("home.contacts.title")} />

        <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
          <Reveal className="flex flex-col gap-6 rounded-2xl bg-card p-6 shadow-soft ring-1 ring-border md:p-8">
            <dl className="flex flex-col gap-6">
              <div className="flex gap-4">
                <MapPin className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-sm text-muted-foreground">{t("home.contacts.address")}</dt>
                  <dd className="text-lg font-semibold">{clinic.address[locale]}</dd>
                </div>
              </div>
              <div className="flex gap-4">
                <Phone className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-sm text-muted-foreground">{t("home.contacts.phone")}</dt>
                  <dd>
                    <a
                      href={clinic.phone.href}
                      className="inline-flex min-h-11 items-center rounded-md text-lg font-semibold outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                    >
                      {clinic.phone.display}
                    </a>
                  </dd>
                </div>
              </div>
              <div className="flex gap-4">
                <Clock className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
                <div>
                  <dt className="text-sm text-muted-foreground">{t("home.contacts.schedule")}</dt>
                  {clinic.schedule.map((row) => (
                    <dd key={row.days.ru} className="text-lg font-semibold">
                      {row.days[locale]}: {row.hours}
                    </dd>
                  ))}
                </div>
              </div>
            </dl>

            <div className="mt-auto flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <BookingButton className={cn(buttonVariants(), "w-full sm:w-auto lg:w-full xl:w-auto")}>
                {t("common.book")}
              </BookingButton>
              <a
                href={clinic.map.routeHref}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto lg:w-full xl:w-auto")}
              >
                <Route aria-hidden="true" />
                {t("home.contacts.route")}
              </a>
            </div>
          </Reveal>

          <Reveal className="overflow-hidden rounded-2xl bg-surface shadow-soft ring-1 ring-border">
            <iframe
              src={clinic.map.embedSrc}
              title={t("home.contacts.mapTitle")}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block aspect-[4/3] h-full min-h-80 w-full border-0 dark:hue-rotate-180 dark:invert-[0.9]"
            />
          </Reveal>
        </div>
      </Container>
    </section>
  )
}
