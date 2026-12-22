import { Mail } from "lucide-react"
import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { BookingSection } from "@/components/sections/BookingSection"
import { Contacts } from "@/components/sections/Contacts"
import { PageHeader } from "@/components/sections/PageHeader"
import { buttonVariants } from "@/components/ui/button"
import { clinic } from "@/content/clinic"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.contacts")
  return { title: t("title"), description: t("description") }
}

export default async function ContactsPage() {
  const t = await getTranslations("pages.contacts")

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <Contacts />
      <BookingSection />
      <section aria-labelledby="write-title" className="py-16 md:py-24">
        <Container>
          <h2 id="write-title" className="text-2xl font-bold tracking-tight md:text-3xl">
            {t("write")}
          </h2>
          <ul className="mt-5 flex flex-wrap gap-3">
            {clinic.socials.map((social) => (
              <li key={social.name}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(buttonVariants({ variant: "outline" }))}
                >
                  {social.name}
                </a>
              </li>
            ))}
            <li>
              <a
                href={`mailto:${clinic.email}`}
                aria-label={`${t("email")}: ${clinic.email}`}
                className={cn(buttonVariants({ variant: "outline" }))}
              >
                <Mail aria-hidden="true" />
                {clinic.email}
              </a>
            </li>
          </ul>
        </Container>
      </section>
    </>
  )
}
