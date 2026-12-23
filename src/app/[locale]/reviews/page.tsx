import type { Metadata } from "next"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { BookingCta } from "@/components/sections/BookingCta"
import { PageHeader } from "@/components/sections/PageHeader"
import { ReviewGrid } from "@/components/sections/ReviewGrid"
import { getContent } from "@/lib/content"
import { pageMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pages.reviews")
  return pageMetadata({ path: "/reviews", title: t("metaTitle"), description: t("description") })
}

export default async function ReviewsPage() {
  const t = await getTranslations("pages.reviews")
  const { reviews } = await getContent()

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <Container className="py-12 md:py-16">
        {reviews.length > 0 ? (
          <ReviewGrid items={reviews} />
        ) : (
          <p className="text-lg text-muted-foreground">{t("empty")}</p>
        )}
      </Container>
      <BookingCta />
    </>
  )
}
