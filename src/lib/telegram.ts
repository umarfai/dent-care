import "server-only"

const timeoutMs = 5000

export type BookingNotice = {
  name: string
  phone: string
  service?: string
  time?: string
  language: string
}

// В режиме HTML Telegram особо понимает только эти символы.
const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

// Уведомляет администратора о заявке. Никогда не бросает ошибку: заявка к этому моменту уже в базе.
// Имя вводит посетитель: экранируем и выводим как код, чтобы адрес сайта в нём не стал ссылкой.
export const notifyBooking = async (booking: BookingNotice): Promise<boolean> => {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!token || !chatId) {
    console.error("Уведомление не отправлено: не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID")
    return false
  }

  const text = [
    "Новая заявка с сайта",
    "",
    `Имя: <code>${escapeHtml(booking.name)}</code>`,
    `Телефон: ${escapeHtml(booking.phone)}`,
    `Услуга: ${escapeHtml(booking.service ?? "не указана")}`,
    `Удобное время: ${escapeHtml(booking.time ?? "не указано")}`,
    `Язык: ${booking.language}`,
  ].join("\n")

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(timeoutMs),
    })
    if (!response.ok) console.error("Уведомление не отправлено, HTTP-статус Telegram:", response.status)
    return response.ok
  } catch (error) {
    // Только тип ошибки: в тексте может оказаться адрес с токеном.
    console.error("Уведомление не отправлено:", error instanceof Error ? error.name : "неизвестная ошибка")
    return false
  }
}
