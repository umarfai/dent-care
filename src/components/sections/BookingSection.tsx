import { Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { BookingForm } from "@/components/booking/BookingForm"
import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/i18n/routing"
import { getContent, getDoctorOptions, getServiceOptions } from "@/lib/content"
import { cn } from "@/lib/utils"

// Блок с формой записи прямо на странице.
export async function BookingSection() {
  const t = await getTranslations("booking")
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <section id="booking" aria-labelledby="booking-title" className="scroll-mt-20 bg-secondary py-16 md:py-24">
      <Container className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
        <div className="flex flex-col items-start gap-6">
          <h2 id="booking-title" className="text-3xl font-bold tracking-tight text-balance md:text-4xl lg:text-5xl">
            {t("title")}
          </h2>
          <p className="max-w-xl text-lg leading-relaxed">{t("lead")}</p>
          <a href={clinic.phone.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            <Phone aria-hidden="true" />
            {clinic.phone.display}
          </a>
        </div>
        <div className="relative overflow-hidden rounded-3xl bg-card p-6 shadow-lifted md:p-8">
          <BookingForm
            services={await getServiceOptions(locale)}
            doctors={await getDoctorOptions(locale)}
            phone={clinic.phone}
          />
        </div>
      </Container>
    </section>
  )
}
