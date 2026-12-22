// Поддельный вход Supabase. Ничего не хранит: всё нужное записано в самом токене.
import { createHash } from "node:crypto"

import { adminCode, adminEmail, adminPassword, emailCode, expiringAdminEmail, newAdminEmail, patientEmail } from "./config.mjs"

const factorId = "00000000-0000-4000-9000-000000000001"
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url")
const now = () => Math.floor(Date.now() / 1000)

const userOf = (email) => {
  const hex = createHash("md5").update(email).digest("hex")
  return {
    id: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4000-8000-${hex.slice(12, 24)}`,
    aud: "authenticated",
    role: "authenticated",
    email,
    factors: [adminEmail, expiringAdminEmail, newAdminEmail].includes(email)
      ? [{ id: factorId, factor_type: "totp", status: email === newAdminEmail ? "unverified" : "verified" }]
      : [],
  }
}

// aal2 - вход подтверждён вторым фактором. method: password или otp (код из письма).
export const makeSession = (email, aal, lifetime = 3600, method = "password") => {
  const user = userOf(email)
  const exp = now() + lifetime
  const payload = { sub: user.id, email, aal, exp, iat: now(), role: "authenticated", session_id: "test", amr: [{ method, timestamp: now() }] }
  return {
    access_token: `${encode({ alg: "HS256", typ: "JWT" })}.${encode(payload)}.${encode("test")}`,
    token_type: "bearer",
    expires_in: lifetime,
    expires_at: exp,
    refresh_token: `${email}|${aal}|3600|${method}`,
    user,
  }
}

const payloadOf = (request) => {
  const token = request.headers.authorization?.replace("Bearer ", "").split(".")[1]
  if (!token) return null
  const payload = JSON.parse(Buffer.from(token, "base64url").toString())
  return payload.exp > now() ? payload : null
}

export const userFromRequest = (request) => {
  const payload = payloadOf(request)
  return payload && userOf(payload.email)
}

// Возвращает [статус, ответ].
export const authRoute = (request, body) => {
  const { pathname, searchParams } = new URL(request.url, "http://localhost")
  const route = `${request.method} ${pathname.replace("/auth/v1", "")}`
  const wrong = [400, { error_code: "invalid_credentials", msg: "Invalid" }]

  if (route === "POST /token" && searchParams.get("grant_type") === "refresh_token") {
    const [email, aal, lifetime, method] = body.refresh_token.split("|")
    return [200, makeSession(email, aal, Number(lifetime), method)]
  }
  if (route === "POST /token") {
    const known = [adminEmail, newAdminEmail, expiringAdminEmail, patientEmail].includes(body.email)
    return known && body.password === adminPassword ? [200, makeSession(body.email, "aal1")] : wrong
  }

  if (route === "POST /otp") return [200, {}]
  if (route === "POST /verify") {
    if (body.token !== emailCode) return [403, { error_code: "otp_expired", msg: "Token has expired or is invalid" }]
    return [200, makeSession(body.email, "aal1", 3600, "otp")]
  }
  // Библиотека перед удалением сама запрашивает пользователя.
  if (/^(GET|DELETE) \/admin\/users\//.test(route)) return [200, { id: pathname.split("/").at(-1) }]

  const user = userFromRequest(request)
  if (!user) return [403, { error_code: "bad_jwt", msg: "Invalid token" }]
  if (route === "GET /user") return [200, user]
  if (route === "POST /logout") return [204]
  if (route === "POST /factors") {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>'
    return [200, { id: factorId, type: "totp", totp: { qr_code: svg, secret: "TESTSECRET", uri: "otpauth://test" } }]
  }
  if (route === `DELETE /factors/${factorId}`) return [200, { id: factorId }]
  if (route === `POST /factors/${factorId}/challenge`) {
    return [200, { id: "challenge", type: "totp", expires_at: now() + 300 }]
  }
  if (route === `POST /factors/${factorId}/verify`) {
    if (body.code !== adminCode) return [422, { error_code: "mfa_verification_failed", msg: "Invalid code" }]
    // Меньше 90 секунд до конца: библиотека продлит вход при следующем запросе.
    return [200, makeSession(user.email, "aal2", user.email === expiringAdminEmail ? 30 : 3600)]
  }
  return [404, { msg: `Нет обработчика: ${route}` }]
}
