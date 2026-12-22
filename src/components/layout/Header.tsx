import { Phone, UserRound } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { buttonVariants } from "@/components/ui/button"
import { cabinetHref, navigation } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { Container } from "./Container"
import { LanguageSwitcher } from "./LanguageSwitcher"
import { Logo } from "./Logo"
import { MobileMenu } from "./MobileMenu"
import { ThemeToggle } from "./ThemeToggle"

export async function Header() {
  const t = await getTranslations()
  const { clinic } = await getContent()
  const items = navigation.map((item) => ({ href: item.href, label: t(`nav.${item.key}`) }))
  const languageNames = { ru: t("language.ru"), kk: t("language.kk") }

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur supports-backdrop-filter:bg-background/75">
      <Container className="flex h-16 items-center justify-between gap-4 lg:h-20">
        <Logo label={t("nav.home")} />

        <nav aria-label={t("nav.label")} className="hidden lg:block">
          <ul className="flex items-center xl:gap-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex min-h-11 items-center rounded-full px-1.5 text-base xl:px-4 font-medium text-foreground/80 outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hidden items-center gap-1 lg:flex xl:gap-3">
          <ThemeToggle label={t("common.theme")} />
          <LanguageSwitcher label={t("language.label")} names={languageNames} />
          <a
            href={clinic.phone.href}
            aria-label={clinic.phone.display}
            className="flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full px-2 font-semibold whitespace-nowrap outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Phone className="size-4 text-brand" aria-hidden="true" />
            {/* На узком экране остаётся значок: вместе с номером шапка не помещается. */}
            <span className="hidden xl:inline">{clinic.phone.display}</span>
          </a>
          <Link
            href={cabinetHref}
            aria-label={t("nav.cabinet")}
            title={t("nav.cabinet")}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
          >
            <UserRound className="size-5" aria-hidden="true" />
          </Link>
          <BookingButton className={cn(buttonVariants())}>{t("common.book")}</BookingButton>
        </div>

        <div className="flex items-center gap-1 lg:hidden">
          <ThemeToggle label={t("common.theme")} />
          <MobileMenu
            items={[...items, { href: cabinetHref, label: t("nav.cabinet") }]}
            phone={clinic.phone}
            labels={{
              open: t("nav.openMenu"),
              close: t("nav.closeMenu"),
              title: t("nav.menuTitle"),
              book: t("common.book"),
              call: t("common.call"),
            }}
            languageSwitcher={
              <LanguageSwitcher label={t("language.label")} names={languageNames} className="w-fit" />
            }
          />
        </div>
      </Container>
    </header>
  )
}
