import { redirect } from "next/navigation"
import { type ReactNode, Suspense } from "react"

import { AdminMenu } from "@/components/admin/AdminMenu"
import { ContentLanguageSwitch } from "@/components/admin/content-language"
import { Container } from "@/components/layout/Container"
import { adminText } from "@/content/admin"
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
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        {localized ? <ContentLanguageSwitch /> : null}
      </div>
      {await children(session)}
    </>
  )
}

async function AdminEmail() {
  return (await requireAdmin())?.email ?? null
}

// Каркас любой страницы админки: меню, проверка роли и содержимое.
export function AdminPage(props: AdminPageProps) {
  return (
    <div className="lg:pl-64">
      <AdminMenu
        email={
          <Suspense>
            <AdminEmail />
          </Suspense>
        }
      />
      <Container className="flex flex-col gap-6 py-6 md:py-8">
        <main className="contents">
          <Suspense
            fallback={
              <p role="status" className="flex min-h-[60svh] items-center justify-center text-center text-lg text-muted-foreground">
                {adminText.loading}
              </p>
            }
          >
            <Guarded {...props} />
          </Suspense>
        </main>
      </Container>
    </div>
  )
}
