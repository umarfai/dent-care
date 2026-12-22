import { Phone } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"

// Призыв записаться в конце внутренних страниц.
export async function BookingCta({ service }: { service?: string }) {
  const t = await getTranslations()
  const { clinic } = await getContent()

  return (
    <section aria-labelledby="cta-title" className="pb-16 md:pb-24">
      <Container>
        <Reveal className="flex flex-col gap-6 rounded-3xl bg-secondary p-6 md:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 id="cta-title" className="text-2xl font-bold tracking-tight md:text-3xl">
              {t("pages.cta.title")}
            </h2>
            <p className="mt-3 text-lg leading-relaxed">{t("pages.cta.text")}</p>
          </div>
          <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
            <BookingButton service={service} className={cn(buttonVariants({ size: "lg" }))}>
              {t("common.book")}
            </BookingButton>
            <a href={clinic.phone.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
              <Phone aria-hidden="true" />
              {t("common.call")}
            </a>
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
