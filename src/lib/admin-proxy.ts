import "server-only"

import { type NextRequest, NextResponse } from "next/server"

import { refreshSession } from "./session-proxy"

// Продлевает вход и отправляет гостей на страницу входа.
// Это только удобство: роль проверяют каждая страница и каждое действие (src/lib/admin-auth.ts).
export const adminProxy = async (request: NextRequest) => {
  const { signedIn, finish } = await refreshSession("admin", request)
  if (signedIn || request.nextUrl.pathname === "/admin/login") return finish(NextResponse.next({ request }))
  return finish(NextResponse.redirect(new URL("/admin/login", request.url)))
}
