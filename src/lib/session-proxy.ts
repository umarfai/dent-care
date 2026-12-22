import "server-only"

import type { NextRequest, NextResponse } from "next/server"

import { createSessionClient, type SessionKind } from "./supabase-session"

// Продлевает вход: страница сама менять cookie не может.
// finish переносит обновлённую сессию в ответ, чтобы её увидел и браузер.
export const refreshSession = async (kind: SessionKind, request: NextRequest) => {
  const updates: ((response: NextResponse) => void)[] = []

  const supabase = createSessionClient(kind, {
    getAll: () => request.cookies.getAll(),
    setAll: (cookies, headers) => {
      cookies.forEach(({ name, value }) => request.cookies.set(name, value))
      updates.push((response) => {
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value))
      })
    },
  })

  const { data } = await supabase.auth.getClaims()
  const finish = <T extends NextResponse>(response: T) => {
    updates.forEach((apply) => apply(response))
    return response
  }
  return { signedIn: Boolean(data), finish }
}
