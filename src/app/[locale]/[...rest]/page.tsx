import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.notFound")
  return { title: t("title") }
}

// Любой неизвестный адрес внутри языка показывает нашу страницу 404 (not-found.tsx).
export default function UnknownPage() {
  notFound()
}
