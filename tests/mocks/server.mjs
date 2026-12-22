// Поддельные Supabase и Telegram: запоминают запросы сайта и ничего не отправляют наружу.
import { createHmac } from "node:crypto"
import { createServer } from "node:http"

import { authRoute, userFromRequest } from "./auth.mjs"
import { addAppointment, appointments, calendarRoute } from "./calendar.mjs"
import { failingName, hangingName, limitedEmail, limitedIp, mockPort, patientEmail, testKey } from "./config.mjs"
import { contentRoute, contentWrites } from "./content.mjs"
import { deletedUsers, patientRoute } from "./patients.mjs"

const bookings = []
const messages = []
const updates = []
const hashOf = (key) => createHmac("sha256", testKey).update(key).digest("hex")
const limitedHashes = [hashOf(limitedIp), hashOf(`login:${limitedIp}`), hashOf(`mail:${limitedEmail}`)]

// Заявки, которые видит админка. Список не меняется: тесты идут одновременно.
const adminBookings = [
  { n: 1, name: "Алия Тестова", phone: "+77011112233", service: "caries", status: "new", note: "" },
  { n: 2, name: "Болат Тестов", phone: "+77055556677", service: null, status: "confirmed", note: "Перезвонить" },
].map(({ n, ...booking }) => ({
  id: `00000000-0000-4000-8000-00000000000${n}`,
  created_at: `2026-12-2${n}T08:30:00.123456+00:00`,
  preferred_time: null,
  locale: "ru",
  ...booking,
}))

const readBody = async (request) => {
  const body = Buffer.concat(await request.toArray())
  return request.headers["content-type"]?.startsWith("application/json") && body.length > 0 ? JSON.parse(body) : body
}

createServer(async (request, response) => {
  const reply = (status, data) => {
    response.writeHead(status, { "Content-Type": "application/json" })
    response.end(data === undefined ? undefined : JSON.stringify(data))
  }
  const { pathname } = new URL(request.url, "http://localhost")
  const route = `${request.method} ${pathname}`

  try {
    // Журнал, который читают тесты.
    if (route === "GET /requests") return reply(200, { bookings, messages, updates, contentWrites, appointments, deletedUsers })

    const body = await readBody(request)
    if (route === "POST /rest/v1/rpc/take_booking_attempt") return reply(200, !limitedHashes.includes(body.p_ip_hash))
    if (route.startsWith("DELETE /auth/v1/admin/users/")) deletedUsers.push(pathname.split("/").at(-1))
    if (pathname.startsWith("/auth/v1/")) return reply(...authRoute(request, body))
    // Права здесь намеренно не проверяются: тесты должны поймать пропущенную проверку в самом сайте.
    if (route === "GET /rest/v1/admins") {
      const user = userFromRequest(request)
      return reply(200, user && user.email !== patientEmail ? [{ user_id: user.id }] : [])
    }
    const patient = patientRoute(request, body, userFromRequest(request), bookings)
    if (patient) return reply(...patient)
    const calendar = calendarRoute(request, body)
    if (calendar) return reply(...calendar)
    if (route === "POST /rest/v1/rpc/list_bookings") {
      const found = adminBookings.filter(
        ({ status, phone }) =>
          (!body.p_status || status === body.p_status) &&
          (!body.p_phones || body.p_phones.some((part) => phone.includes(part)))
      )
      return reply(200, found.reverse())
    }
    if (route === "POST /rest/v1/rpc/update_booking") {
      updates.push(body)
      return reply(204)
    }
    if (route === "POST /rest/v1/bookings") {
      if (body.name === failingName) return reply(500, { code: "TEST", message: "Сбой для теста" })
      if (body.name === hangingName) return
      const refusal = body.doctor ? addAppointment(body) : null
      if (refusal) return reply(...refusal)
      bookings.push({ id: crypto.randomUUID(), status: "new", ...body })
      return reply(201)
    }
    if (/^POST \/telegram\/bot[^/]+\/sendMessage$/.test(route)) {
      messages.push(body)
      return reply(200, { ok: true })
    }
    const content = contentRoute(request, body)
    if (content) return reply(...content)
    return reply(404, { message: `Нет обработчика: ${route}` })
  } catch (error) {
    return reply(500, { message: String(error) })
  }
}).listen(mockPort, "127.0.0.1")
