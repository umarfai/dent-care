import "server-only"

import { type CookieMethodsServer, createServerClient } from "@supabase/ssr"

import { siteUrl } from "./site"
import { fetchWithTimeout } from "./supabase"

// Если администратор ничего не делает 12 часов, браузер забудет вход.
const maxIdleSeconds = 60 * 60 * 12

// Клиент от имени вошедшего пользователя: права ограничивает сама база (RLS).
// Cookie с сессией недоступна скриптам страницы и отправляется только на адреса /admin.
export const createSessionClient = ({ getAll, setAll }: CookieMethodsServer) => {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    throw new Error("Не заданы SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY")
  }

  return createServerClient(url, key, {
    cookieOptions: {
      name: "dentcare-admin",
      path: "/admin",
      httpOnly: true,
      sameSite: "lax",
      secure: siteUrl.startsWith("https://"),
    },
    cookies: {
      getAll,
      setAll: (cookies, headers) =>
        setAll?.(
          cookies.map(({ name, value, options }) => ({
            name,
            value,
            // maxAge 0 означает удаление, его не трогаем.
            options: options.maxAge ? { ...options, maxAge: maxIdleSeconds } : options,
          })),
          headers
        ),
    },
    global: { fetch: fetchWithTimeout },
  })
}
