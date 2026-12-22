import { hasLocale } from "next-intl"
import { getRequestConfig } from "next-intl/server"
import { locale as rootLocale } from "next/root-params"

import { routing } from "./routing"

// Язык берётся из сегмента [locale] в адресе, тексты интерфейса - из src/messages.
export default getRequestConfig(async ({ locale }) => {
  const requested = locale ?? (await rootLocale())
  const current = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale

  return {
    locale: current,
    messages: (await import(`../messages/${current}.json`)).default,
  }
})
