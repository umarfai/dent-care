import type { NextRequest } from "next/server"
import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"
import { adminProxy } from "./lib/admin-proxy"
import { refreshSession } from "./lib/session-proxy"

// Перенаправляет "/" на "/ru" (или "/kk") и запоминает выбранный язык.
const localeProxy = createMiddleware(routing)

const cabinetPath = new RegExp(`^/(${routing.locales.join("|")})/cabinet/?$`)

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  // Админка только на русском, языка в адресе нет.
  if (/^\/admin(\/|$)/.test(pathname)) return adminProxy(request)
  if (cabinetPath.test(pathname)) {
    const { finish } = await refreshSession("patient", request)
    return finish(localeProxy(request))
  }
  return localeProxy(request)
}

export const config = {
  // Все адреса, кроме служебных (_next, api) и файлов с точкой (favicon.ico, картинки).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}
