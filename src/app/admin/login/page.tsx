import { redirect } from "next/navigation"
import { Suspense } from "react"

import { CodeForm, EnrollForm, PasswordForm } from "@/components/admin/LoginForms"
import { adminText } from "@/content/admin"
import { getAdminSession } from "@/lib/admin-auth"

async function LoginStep() {
  const session = await getAdminSession()
  if (!session) return <PasswordForm />
  if (session.confirmed) redirect("/admin")

  const { data, error } = await session.supabase.auth.mfa.listFactors()
  if (error) throw new Error("Второй фактор не проверен")
  return data.totp.length > 0 ? <CodeForm /> : <EnrollForm />
}

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-md flex-col justify-center px-4 py-10">
      <Suspense fallback={<p role="status">{adminText.loading}</p>}>
        <LoginStep />
      </Suspense>
    </main>
  )
}
