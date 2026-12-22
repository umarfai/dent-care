import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { getContent } from "@/lib/content"
import { cn } from "@/lib/utils"

import { ReviewGrid } from "./ReviewGrid"
import { SectionHeading } from "./SectionHeading"

export async function Reviews() {
  const t = await getTranslations("home.reviews")
  const { reviews } = await getContent()
  if (reviews.length === 0) return null

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 py-16 md:py-24">
      <Container>
        <SectionHeading
          id="reviews-title"
          title={t("title")}
          lead={t("lead")}
          action={
            <Link href="/reviews" className={cn(buttonVariants({ variant: "outline" }))}>
              {t("all")}
            </Link>
          }
        />

        <ReviewGrid items={reviews.slice(0, 3)} />
      </Container>
    </section>
  )
}
