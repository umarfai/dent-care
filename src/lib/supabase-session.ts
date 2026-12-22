import "server-only"

import { type CookieMethodsServer, createServerClient } from "@supabase/ssr"

import { siteUrl } from "./site"
import { fetchWithTimeout } from "./supabase"

// Входы администратора и пациента не смешиваются: у каждого своя cookie.
// maxIdle - через сколько секунд бездействия браузер забудет вход.
const sessions = {
  // Отправляется только на адреса /admin.
  admin: { name: "dentcare-admin", path: "/admin", maxIdle: 60 * 60 * 12 },
  // Нужна на всех страницах: форма записи открывается с любой и связывает запись с пациентом.
  patient: { name: "dentcare-patient", path: "/", maxIdle: 60 * 60 * 24 * 30 },
}
export type SessionKind = keyof typeof sessions

// Клиент от имени вошедшего пользователя: права ограничивает сама база (RLS).
// Cookie с сессией недоступна скриптам страницы.
export const createSessionClient = (kind: SessionKind, { getAll, setAll }: CookieMethodsServer) => {
  const { name: cookieName, path, maxIdle } = sessions[kind]
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_PUBLISHABLE_KEY

  if (!url || !key) {
    throw new Error("Не заданы SUPABASE_URL и SUPABASE_PUBLISHABLE_KEY")
  }

  return createServerClient(url, key, {
    cookieOptions: {
      name: cookieName,
      path,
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
            options: options.maxAge ? { ...options, maxAge: maxIdle } : options,
          })),
          headers
        ),
    },
    global: { fetch: fetchWithTimeout },
  })
}
