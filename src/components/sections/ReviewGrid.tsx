import { Quote, Star } from "lucide-react"
import { getLocale, getTranslations } from "next-intl/server"

import type { Review } from "@/content/reviews"
import type { Locale } from "@/i18n/routing"
import { formatDate } from "@/lib/format"

import { Reveal } from "./Reveal"

export async function ReviewGrid({ items }: { items: Review[] }) {
  const t = await getTranslations("home.reviews")
  const locale = (await getLocale()) as Locale

  return (
    <ul className="grid gap-4 md:grid-cols-3 lg:gap-6">
      {items.map((review, index) => (
        <li key={review.name}>
          <Reveal delay={(index % 3) * 0.06} className="h-full">
            <figure className="relative flex h-full flex-col gap-4 rounded-2xl bg-card p-6 shadow-soft ring-1 ring-border">
              <Quote className="absolute top-6 right-6 size-8 text-secondary" aria-hidden="true" />
              <div role="img" aria-label={t("rating", { rating: review.rating })} className="flex gap-0.5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star
                    key={i}
                    className={i < review.rating ? "size-5 fill-warm text-warm" : "size-5 text-border"}
                    aria-hidden="true"
                  />
                ))}
              </div>
              <blockquote className="leading-relaxed">{review.text[locale]}</blockquote>
              <figcaption className="mt-auto flex flex-col border-t border-border pt-4">
                <span className="font-semibold">{review.name}</span>
                <time dateTime={review.date} className="text-sm text-muted-foreground">
                  {formatDate(review.date, locale)}
                </time>
              </figcaption>
            </figure>
          </Reveal>
        </li>
      ))}
    </ul>
  )
}
