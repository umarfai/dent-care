import type { Metadata } from "next"
import { Manrope } from "next/font/google"
import { notFound } from "next/navigation"
import { locale as rootLocale } from "next/root-params"
import { hasLocale, NextIntlClientProvider } from "next-intl"
import { getTranslations } from "next-intl/server"

import { Footer } from "@/components/layout/Footer"
import { Header } from "@/components/layout/Header"
import { MobileBar } from "@/components/layout/MobileBar"
import { routing } from "@/i18n/routing"

import "../globals.css"

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
  display: "swap",
})

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta")
  return {
    title: t("title"),
    description: t("description"),
  }
}

export default async function RootLayout({ children }: LayoutProps<"/[locale]">) {
  const locale = await rootLocale()
  if (!hasLocale(routing.locales, locale)) notFound()

  const t = await getTranslations("common")

  return (
    <html lang={locale} className={`${manrope.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <NextIntlClientProvider>
          <a
            href="#main"
            className="sr-only z-50 rounded-full bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
          >
            {t("skipToContent")}
          </a>
          <Header />
          <main id="main" className="flex flex-1 flex-col">
            {children}
          </main>
          <Footer />
          <MobileBar />
        </NextIntlClientProvider>
      </body>
    </html>
  )
}
