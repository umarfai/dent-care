import "server-only"

import { cache } from "react"

import { createCookieClient } from "./cookie-client"

// Кто открыл страницу. null - гость, обычный пользователь или вход не по паролю:
// код из письма открывает только кабинет пациента. То же правило в базе - функция is_admin.
// Вызывается первой строкой в каждом действии и на каждой странице админки.
export const requireAdmin = cache(async () => {
  const supabase = await createCookieClient("admin")
  const { data } = await supabase.auth.getClaims()
  if (!data) return null

  const { sub, email, amr } = data.claims
  const byPassword = amr?.some((login) => typeof login === "object" && login.method === "password")
  if (!byPassword) return null

  const { data: admin, error } = await supabase.from("admins").select("user_id").eq("user_id", sub).maybeSingle()
  if (error) throw new Error(`Роль не проверена, код ошибки: ${error.code || "нет"}`)
  return admin ? { supabase, userId: sub, email: email ?? "" } : null
})

export type AdminSession = NonNullable<Awaited<ReturnType<typeof requireAdmin>>>
