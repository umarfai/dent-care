import { ArrowRight, Star } from "lucide-react"
import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import { BookingButton } from "@/components/booking/BookingButton"
import { Container } from "@/components/layout/Container"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { heroImage, stats } from "@/content/home"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"

export async function Hero() {
  const t = await getTranslations("home.hero")
  const locale = (await getLocale()) as Locale

  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden bg-surface">
      <Container className="grid items-center gap-10 py-12 md:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24">
        <div className="flex flex-col items-start gap-6">
          <Badge variant="outline" className="gap-1.5 bg-background">
            <Star className="size-3.5 fill-warm text-warm" aria-hidden="true" />
            {t("badge")}
          </Badge>
          <h1
            id="hero-title"
            className="text-4xl leading-tight font-extrabold tracking-tight text-balance md:text-5xl lg:text-6xl"
          >
            {t("title")}
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl">
            {t("subtitle")}
          </p>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <BookingButton className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
              {t("cta")}
              <ArrowRight data-icon="inline-end" aria-hidden="true" />
            </BookingButton>
            <Link
              href="/#services"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full sm:w-auto")}
            >
              {t("secondary")}
            </Link>
          </div>

          <dl aria-label={t("statsLabel")} className="mt-4 grid w-full grid-cols-3 gap-4 border-t border-border pt-6 sm:max-w-lg">
            {stats.map((stat) => (
              <div key={stat.value} className="flex flex-col gap-1">
                <dt className="order-2 text-sm leading-snug text-muted-foreground">{stat.label[locale]}</dt>
                <dd className="order-1 text-2xl font-bold text-primary md:text-3xl">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Reveal className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl shadow-lifted lg:aspect-[8/9]">
            <Image
              src={heroImage}
              alt={t("imageAlt")}
              fill
              priority
              unoptimized
              sizes="(min-width: 1024px) 540px, 100vw"
              className="object-cover"
            />
          </div>
        </Reveal>
      </Container>
    </section>
  )
}
