import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { doctors } from "@/content/doctors"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

// На мобильном - горизонтальная лента с прокруткой пальцем, на десктопе - сетка.
export async function Doctors() {
  const t = await getTranslations("home.doctors")
  const locale = (await getLocale()) as Locale

  return (
    <section id="doctors" aria-labelledby="doctors-title" className="scroll-mt-24 py-16 md:py-24">
      <Container>
        <SectionHeading
          id="doctors-title"
          title={t("title")}
          lead={t("lead")}
          action={
            <Link href="/doctors" className={cn(buttonVariants({ variant: "outline" }))}>
              {t("all")}
            </Link>
          }
        />

        <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4 lg:gap-6">
          {doctors.map((doctor, index) => (
            <li key={doctor.slug} className="w-[75%] shrink-0 snap-start sm:w-[45%] md:w-auto">
              <Reveal delay={(index % 4) * 0.06} className="h-full">
                <Link
                  href={`/doctors/${doctor.slug}`}
                  className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-soft ring-1 ring-border outline-none transition-shadow hover:shadow-lifted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="relative block aspect-[4/5] overflow-hidden bg-secondary">
                    <Image
                      src={doctor.photo}
                      alt={t("photoAlt", { name: doctor.name[locale] })}
                      fill
                      unoptimized
                      sizes="(min-width: 1024px) 270px, (min-width: 768px) 50vw, 75vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  </span>
                  <span className="flex flex-col gap-1 p-5">
                    <span className="text-lg font-semibold">{doctor.name[locale]}</span>
                    <span className="text-muted-foreground">{doctor.role[locale]}</span>
                    <span className="mt-2 text-sm font-semibold text-primary">
                      {t("experience", { years: doctor.experience })}
                    </span>
                  </span>
                </Link>
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
