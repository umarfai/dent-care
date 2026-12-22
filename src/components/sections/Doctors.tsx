import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { DoctorCard } from "./DoctorCard"
import { Reveal } from "./Reveal"
import { SectionHeading } from "./SectionHeading"

// На мобильном - горизонтальная лента с прокруткой пальцем, на десктопе - сетка.
export async function Doctors() {
  const t = await getTranslations("home.doctors")
  const { doctors } = await getContent()
  if (doctors.length === 0) return null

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
                <DoctorCard doctor={doctor} />
              </Reveal>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  )
}
