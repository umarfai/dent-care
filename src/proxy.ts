import type { NextRequest } from "next/server"
import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"
import { adminProxy } from "./lib/admin-proxy"

// Перенаправляет "/" на "/ru" (или "/kk") и запоминает выбранный язык.
const localeProxy = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  // Админка только на русском, языка в адресе нет.
  return /^\/admin(\/|$)/.test(request.nextUrl.pathname) ? adminProxy(request) : localeProxy(request)
}

export const config = {
  // Все адреса, кроме служебных (_next, api) и файлов с точкой (favicon.ico, картинки).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}
