import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import { clinicName, navigation, privacyHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { getContent } from "@/lib/content"

import { Container } from "./Container"
import { Logo } from "./Logo"

const linkClass =
  "inline-flex min-h-11 items-center gap-2 rounded-md outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"

export async function Footer() {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale
  const { clinic } = await getContent()

  return (
    <footer className="mt-auto border-t border-border/60 bg-surface">
      <Container className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:py-16">
        <div className="flex flex-col gap-4">
          <Logo label={t("nav.home")} className="self-start" />
          <p className="text-muted-foreground">{t("footer.about")}</p>
          <div>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              {t("footer.socials")}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {clinic.socials.map((social) => (
                <li key={social.name}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 text-sm font-semibold outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {social.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-bold">{t("footer.contacts")}</h2>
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

        <div>
          <h2 className="mb-3 text-lg font-bold">{t("footer.schedule")}</h2>
          <ul className="flex flex-col gap-2">
            {clinic.schedule.map((row) => (
              <li key={row.days.ru} className="flex items-center gap-2">
                <Clock className="size-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="w-16 text-muted-foreground">{row.days[locale]}</span>
                <span className="font-semibold">{row.hours}</span>
              </li>
            ))}
          </ul>
        </div>

        <nav aria-label={t("footer.links")}>
          <h2 className="mb-3 text-lg font-bold">{t("footer.links")}</h2>
          <ul className="flex flex-col">
            {navigation.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {t(`nav.${item.key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Container>

      <div className="border-t border-border/60">
        <Container className="flex flex-col gap-2 py-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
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
