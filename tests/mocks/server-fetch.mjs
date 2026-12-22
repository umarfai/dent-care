// Подключается к серверу сайта только в тестах (playwright.config.ts).
// Запросы к Telegram уходят в поддельный сервер, остальные внешние адреса закрыты.
import { mockUrl } from "./config.mjs"

const realFetch = globalThis.fetch

globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.hostname === "api.telegram.org") return realFetch(`${mockUrl}/telegram${url.pathname}`, init)
  if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
    return Promise.reject(new Error(`В тестах закрыт внешний адрес: ${url.hostname}`))
  }
  return realFetch(input, init)
}
