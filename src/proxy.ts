import createMiddleware from "next-intl/middleware"

import { routing } from "./i18n/routing"

// Перенаправляет "/" на "/ru" (или "/kk") и запоминает выбранный язык.
export default createMiddleware(routing)

export const config = {
  // Все адреса, кроме служебных (_next, api) и файлов с точкой (favicon.ico, картинки).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
}
