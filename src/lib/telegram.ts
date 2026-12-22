import "server-only"

const timeoutMs = 5000

export type BookingNotice = {
  name: string
  phone: string
  service?: string
  time?: string
  language: string
}

// Уведомляет администратора о заявке. Никогда не бросает ошибку: заявка к этому моменту уже в базе.
// Текст уходит без parse_mode, поэтому разметку из имени Telegram не исполняет.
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
    `Имя: ${booking.name}`,
    `Телефон: ${booking.phone}`,
    `Услуга: ${booking.service ?? "не указана"}`,
    `Удобное время: ${booking.time ?? "не указано"}`,
    `Язык: ${booking.language}`,
  ].join("\n")

  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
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
