import "server-only"

import { cookies } from "next/headers"
import { connection } from "next/server"

import { createSessionClient, type SessionKind } from "./supabase-session"

// Клиент Supabase с сессией из cookie: для страниц и действий.
export const createCookieClient = async (kind: SessionKind) => {
  // Библиотека входа читает текущее время: это можно только при настоящем запросе, а не при сборке страницы заранее.
  await connection()
  const store = await cookies()
  return createSessionClient(kind, {
    getAll: () => store.getAll(),
    setAll: (list) => {
      try {
        list.forEach(({ name, value, options }) => store.set(name, value, options))
      } catch {
        // Страница не может менять cookie: сессию уже продлил src/proxy.ts.
      }
    },
  })
}
