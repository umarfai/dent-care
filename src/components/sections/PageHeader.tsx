import { ChevronRight } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { Container } from "@/components/layout/Container"
import { Link } from "@/i18n/navigation"

type PageHeaderProps = {
  title: string
  lead?: string
  // Промежуточный раздел в "хлебных крошках", например "Услуги" на странице услуги.
  parent?: { href: string; label: string }
  children?: React.ReactNode
  aside?: React.ReactNode
}

const crumbClass =
  "inline-flex min-h-11 items-center rounded-md outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"

// Верх внутренней страницы: путь по сайту, h1, пояснение и (необязательно) картинка справа.
export async function PageHeader({ title, lead, parent, children, aside }: PageHeaderProps) {
  const t = await getTranslations("pages.common")
  const separator = <ChevronRight className="size-4 shrink-0" aria-hidden="true" />

  const text = (
    <div className="flex flex-col items-start gap-5">
      <h1 className="max-w-full text-3xl leading-tight font-extrabold tracking-tight text-balance break-words sm:text-4xl md:text-5xl">
        {title}
      </h1>
      {lead ? <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">{lead}</p> : null}
      {children}
    </div>
  )

  return (
    <div className="bg-surface">
      <Container className="pt-4 pb-10 md:pt-6 md:pb-16">
        <nav aria-label={t("breadcrumbs")} className="mb-4 md:mb-6">
          <ol className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
            <li>
              <Link href="/" className={crumbClass}>
                {t("home")}
              </Link>
            </li>
            {parent ? (
              <li className="flex items-center gap-2">
                {separator}
                <Link href={parent.href} className={crumbClass}>
                  {parent.label}
                </Link>
              </li>
            ) : null}
            <li className="flex items-center gap-2">
              {separator}
              <span aria-current="page" className="text-foreground">
                {title}
              </span>
            </li>
          </ol>
        </nav>

        {aside ? (
          <div className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
            {text}
            {aside}
          </div>
        ) : (
          text
        )}
      </Container>
    </div>
  )
}
