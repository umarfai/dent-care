import "server-only"

import { createClient } from "@supabase/supabase-js"

const timeoutMs = 5000

// Без ограничения зависшая база держала бы посетителя на "Отправляем..." вместо сообщения с телефоном клиники.
export const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(timeoutMs)
  return fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout })
}

// Серверный клиент с секретным ключом: обходит RLS, в браузер попадать не должен.
export const createSupabaseClient = () => {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY

  if (!url || !key) {
    throw new Error("Не заданы SUPABASE_URL и SUPABASE_SECRET_KEY")
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchWithTimeout },
  })
}
