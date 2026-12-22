import "server-only"

import { cache } from "react"

import { createCookieClient } from "./cookie-client"

// Кто открыл страницу. null - гость или обычный пользователь.
// confirmed - вход подтверждён вторым фактором, без него данные показывать нельзя.
export const getAdminSession = cache(async () => {
  const supabase = await createCookieClient("admin")
  const { data } = await supabase.auth.getClaims()
  if (!data) return null

  const { sub, email, aal } = data.claims
  const { data: admin, error } = await supabase.from("admins").select("user_id").eq("user_id", sub).maybeSingle()
  if (error) throw new Error(`Роль не проверена, код ошибки: ${error.code || "нет"}`)
  if (!admin) return null

  return { supabase, userId: sub, email: email ?? "", confirmed: aal === "aal2" }
})

export type AdminSession = NonNullable<Awaited<ReturnType<typeof getAdminSession>>>

// Вызывается первой строкой в каждом действии и на каждой странице админки.
export const requireAdmin = async () => {
  const session = await getAdminSession()
  return session?.confirmed ? session : null
}
