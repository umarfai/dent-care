import "server-only"

import { cache } from "react"

import { createCookieClient } from "./cookie-client"

// Вошедший пациент или null. Вызывается первой строкой в каждом действии кабинета.
// Считается только вход по коду из письма, как и в базе (функция patient_id).
export const getPatientSession = cache(async () => {
  const supabase = await createCookieClient("patient")
  const { data } = await supabase.auth.getClaims()
  if (!data) return null

  const { sub, email, amr } = data.claims
  const byEmail = amr?.some((login) => typeof login === "object" && login.method === "otp")
  return byEmail ? { supabase, userId: sub, email: email ?? "" } : null
})

export type PatientSession = NonNullable<Awaited<ReturnType<typeof getPatientSession>>>
