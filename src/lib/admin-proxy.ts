import "server-only"

import { type NextRequest, NextResponse } from "next/server"

import { createSessionClient } from "./supabase-session"

// Продлевает вход и отправляет гостей на страницу входа.
// Это только удобство: роль проверяют каждая страница и каждое действие (src/lib/admin-auth.ts).
export const adminProxy = async (request: NextRequest) => {
  let response = NextResponse.next({ request })

  const supabase = createSessionClient({
    getAll: () => request.cookies.getAll(),
    setAll: (cookies, headers) => {
      // Обновлённую сессию должна увидеть и страница, и браузер.
      cookies.forEach(({ name, value }) => request.cookies.set(name, value))
      response = NextResponse.next({ request })
      cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
    },
  })

  const { data } = await supabase.auth.getClaims()
  if (data || request.nextUrl.pathname === "/admin/login") return response

  const redirect = NextResponse.redirect(new URL("/admin/login", request.url))
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
  return redirect
}
