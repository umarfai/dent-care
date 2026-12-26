import { redirect } from "next/navigation"
import { Suspense } from "react"

import { PasswordForm } from "@/components/admin/PasswordForm"
import { adminText } from "@/content/admin"
import { requireAdmin } from "@/lib/admin-auth"

async function LoginStep() {
  if (await requireAdmin()) redirect("/admin")
  return <PasswordForm />
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-10">
      <Suspense
        fallback={
          <p role="status" className="flex min-h-[60svh] items-center justify-center text-center text-lg text-muted-foreground">
            {adminText.loading}
          </p>
        }
      >
        <LoginStep />
      </Suspense>
    </main>
  )
}
