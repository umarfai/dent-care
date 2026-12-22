// Поддельные Supabase и Telegram: запоминают запросы сайта и ничего не отправляют наружу.
import { createHmac } from "node:crypto"
import { createServer } from "node:http"

import { failingName, hangingName, limitedIp, mockPort, testKey } from "./config.mjs"

const bookings = []
const messages = []
const limitedHash = createHmac("sha256", testKey).update(limitedIp).digest("hex")

const readJson = async (request) => {
  let body = ""
  for await (const chunk of request) body += chunk
  return body ? JSON.parse(body) : null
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
    if (route === "GET /requests") return reply(200, { bookings, messages })

    const body = await readJson(request)
    if (route === "POST /rest/v1/rpc/take_booking_attempt") return reply(200, body.p_ip_hash !== limitedHash)
    if (route === "POST /rest/v1/bookings") {
      if (body.name === failingName) return reply(500, { code: "TEST", message: "Сбой для теста" })
      if (body.name === hangingName) return
      bookings.push(body)
      return reply(201)
    }
    if (/^POST \/telegram\/bot[^/]+\/sendMessage$/.test(route)) {
      messages.push(body)
      return reply(200, { ok: true })
    }
    return reply(404, { message: `Нет обработчика: ${route}` })
  } catch (error) {
    return reply(500, { message: String(error) })
  }
}).listen(mockPort, "127.0.0.1")
