"use client"

import { useLocale } from "next-intl"

import { Link, usePathname } from "@/i18n/navigation"
import { routing } from "@/i18n/routing"
import { cn } from "@/lib/utils"

type LanguageSwitcherProps = {
  label: string
  names: Record<string, string>
  className?: string
}

// Переключатель RU / KK: открывает ту же страницу на другом языке.
export function LanguageSwitcher({ label, names, className }: LanguageSwitcherProps) {
  const pathname = usePathname()
  const current = useLocale()

  return (
    <nav aria-label={label} className={cn("flex items-center rounded-full bg-muted p-1", className)}>
      {routing.locales.map((locale) => {
        const active = locale === current
        return (
          <Link
            key={locale}
            href={pathname}
            locale={locale}
            lang={locale}
            aria-label={names[locale]}
            aria-current={active ? "true" : undefined}
            className={cn(
              "flex h-9 min-w-11 items-center justify-center rounded-full px-3 text-sm font-semibold uppercase outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
              active
                ? "bg-background text-foreground shadow-soft"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {locale}
          </Link>
        )
      })}
    </nav>
  )
}
