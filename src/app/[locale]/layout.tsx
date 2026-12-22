import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { locale as rootLocale } from "next/root-params"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations } from "next-intl/server"

import { BookingProvider } from "@/components/booking/BookingProvider"
import { Footer } from "@/components/layout/Footer"
import { Header } from "@/components/layout/Header"
import { MobileBar } from "@/components/layout/MobileBar"
import { ThemeScript } from "@/components/layout/ThemeScript"
import { clinicName } from "@/content/clinic"
import { routing } from "@/i18n/routing"
import { getContent, getDoctorOptions, getServiceOptions } from "@/lib/content"
import { manrope } from "@/lib/fonts"
import { siteUrl } from "@/lib/site"

import "../globals.css"

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta")
  return {
    metadataBase: new URL(siteUrl),
    // Внутренние страницы задают свой заголовок, название клиники добавляется само.
    title: { default: t("title"), template: `%s — ${clinicName}` },
    description: t("description"),
  }
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale()
  if (!hasLocale(routing.locales, locale)) notFound()

  const t = await getTranslations("common")
  const { booking } = await getMessages()
  const { clinic } = await getContent()

  return (
    <html lang={locale} className={`${manrope.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="flex min-h-full flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <ThemeScript />
        {/* В браузере переводы нужны только форме записи, остальные тексты уже в готовой странице. */}
        <NextIntlClientProvider messages={{ booking }}>
          <a
            href="#main"
            className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            {t("skipToContent")}
          </a>
          <BookingProvider
            services={await getServiceOptions(locale)}
            doctors={await getDoctorOptions(locale)}
            phone={clinic.phone}
          >
            <Header />
            <main id="main" className="flex flex-1 flex-col">
              {children}
            </main>
            <Footer />
            <MobileBar />
          </BookingProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
