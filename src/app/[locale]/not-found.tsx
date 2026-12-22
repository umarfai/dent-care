import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

export default async function NotFound() {
  const t = await getTranslations("pages.notFound")

  return (
    <Container className="flex flex-1 flex-col items-center justify-center gap-5 py-20 text-center md:py-28">
      <p aria-hidden="true" className="text-7xl font-extrabold text-brand md:text-9xl">
        404
      </p>
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">{t("title")}</h1>
      <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{t("text")}</p>
      <div className="mt-3 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
        <Link href="/" className={cn(buttonVariants({ size: "lg" }))}>
          {t("home")}
        </Link>
        <Link href="/services" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          {t("services")}
        </Link>
      </div>
    </Container>
  )
}
