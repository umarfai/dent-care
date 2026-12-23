import Link from "next/link"
import { redirect } from "next/navigation"
import { type ReactNode, Suspense } from "react"

import { signOut } from "@/app/actions/admin"
import { ContentLanguageSwitch } from "@/components/admin/content-language"
import { Container } from "@/components/layout/Container"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Button } from "@/components/ui/button"
import { adminSections, adminText, contentText } from "@/content/admin"
import { type AdminSession, requireAdmin } from "@/lib/admin-auth"

type AdminPageProps = {
  title: string
  // На странице есть тексты на двух языках: показать переключатель.
  localized?: boolean
  // Вызывается только после проверки роли.
  children: (session: AdminSession) => ReactNode | Promise<ReactNode>
}

async function Guarded({ title, localized, children }: AdminPageProps) {
  const session = await requireAdmin()
  if (!session) redirect("/admin/login")

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <form action={signOut} className="flex flex-wrap items-center gap-3">
          <span className="text-sm break-all text-muted-foreground">{session.email}</span>
          {localized ? <ContentLanguageSwitch /> : null}
          <ThemeToggle label={adminText.theme} />
          <Button type="submit" variant="outline">
            {adminText.signOut}
          </Button>
        </form>
      </div>
      <nav aria-label={contentText.navLabel}>
        <ul className="flex flex-wrap gap-2">
          {adminSections.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                // Без предзагрузки: каждая ссылка лишний раз проверяла бы вход.
                prefetch={false}
                className="inline-flex min-h-11 items-center rounded-full border border-border bg-background px-4 font-semibold outline-none hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {await children(session)}
    </>
  )
}

// Каркас любой страницы админки: проверка роли, меню и выход.
export function AdminPage(props: AdminPageProps) {
  return (
    <Container className="flex flex-col gap-6 py-6 md:py-10">
      <main className="contents">
        <Suspense fallback={<p role="status">{adminText.loading}</p>}>
          <Guarded {...props} />
        </Suspense>
      </main>
    </Container>
  )
}
