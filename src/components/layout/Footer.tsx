import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { cabinetHref, clinicName, navigation, privacyHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"

import { Container } from "./Container"
import { Logo } from "./Logo"
import { SocialLinks } from "./SocialLinks"

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"

// На телефоне блоки идут друг под другом через линию и занимают всю ширину.
const blockClass = "border-t border-border/60 pt-6 sm:border-t-0 sm:pt-0"

export async function Footer() {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <footer className="mt-auto border-t border-border/60 bg-surface">
      <Container className="grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 sm:gap-10 sm:py-12 lg:grid-cols-4 lg:py-16">
        <div className="flex flex-col gap-4">
          <Logo label={t("nav.home")} className="self-start" />
          <p className="text-muted-foreground">{t("footer.about")}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 sm:block">
            <h2 className="text-sm sm:mb-2 font-semibold uppercase tracking-wide text-muted-foreground">
              {t("footer.socials")}
            </h2>
            <SocialLinks socials={clinic.socials} />
          </div>
        </div>

        <div className={blockClass}>
          <h2 className="mb-1 text-lg font-bold sm:mb-3">{t("footer.contacts")}</h2>
          <ul className="flex flex-col">
            <li>
              <a href={clinic.phone.href} className={`${linkClass} font-semibold`}>
                <Phone className="size-4 text-brand" aria-hidden="true" />
                {clinic.phone.display}
              </a>
            </li>
            <li>
              <a href={`mailto:${clinic.email}`} className={linkClass}>
                <Mail className="size-4 text-brand" aria-hidden="true" />
                {clinic.email}
              </a>
            </li>
            <li className="flex gap-2 py-3">
              <MapPin className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
              <address className="not-italic">{clinic.address[locale]}</address>
            </li>
          </ul>
        </div>

        <div className={blockClass}>
          <h2 className="mb-3 text-lg font-bold">{t("footer.schedule")}</h2>
          <ul className="flex flex-col gap-2">
            {clinic.schedule.map((row) => (
              <li key={row.days.ru} className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="w-16 text-muted-foreground">{row.days[locale]}</span>
                <span className="ml-auto font-semibold sm:ml-0">{row.hours}</span>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={t("footer.links")} className={blockClass}>
          <h2 className="mb-1 text-lg font-bold sm:mb-3">{t("footer.links")}</h2>
          <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-1">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {t(`nav.${item.key}`)}
                </Link>
              </li>
            ))}
            <li>
              <Link href={cabinetHref} className={linkClass}>
                {t("nav.cabinet")}
              </Link>
            </li>
          </ul>
        </nav>
      </Container>

      <div className="border-t border-border/60">
        <Container className="flex flex-col gap-1 py-4 text-sm sm:gap-2 sm:py-6 text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {clinicName}. {t("footer.rights")}
          </p>
          <Link href={privacyHref} className={linkClass}>
            {t("footer.privacy")}
          </Link>
        </Container>
      </div>
    </footer>
  )
}
