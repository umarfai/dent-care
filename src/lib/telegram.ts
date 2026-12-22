import "server-only"

const timeoutMs = 5000

export type BookingNotice = {
  name: string
  phone: string
  service?: string
  time?: string
  // Запись на точное время: "25 декабря, 10:00" и имя врача.
  appointment?: { time: string; doctor: string }
  language: string
}

// В режиме HTML Telegram особо понимает только эти символы.
const escapeHtml = (value: string) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

// Никогда не бросает ошибку: изменения к этому моменту уже в базе.
const send = async (text: string): Promise<boolean> => {
  const token = process.env.TELEGRAM_BOT_TOKEN
  const chatId = process.env.TELEGRAM_CHAT_ID

  if (!token || !chatId) {
    console.error("Уведомление не отправлено: не заданы TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID")
    return false
  }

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

// Имя вводит посетитель: экранируем и выводим как код, чтобы адрес сайта в нём не стал ссылкой.
const contactLines = ({ name, phone }: { name: string; phone: string }) => [
  `Имя: <code>${escapeHtml(name)}</code>`,
  `Телефон: ${escapeHtml(phone)}`,
]

export const notifyBooking = (booking: BookingNotice): Promise<boolean> =>
  send(
    [
      booking.appointment ? "Новая запись с сайта" : "Новая заявка с сайта",
      "",
      ...contactLines(booking),
      `Услуга: ${escapeHtml(booking.service ?? "не указана")}`,
      ...(booking.appointment
        ? [`Время: ${escapeHtml(booking.appointment.time)}`, `Врач: ${escapeHtml(booking.appointment.doctor)}`]
        : [`Удобное время: ${escapeHtml(booking.time ?? "не указано")}`]),
      `Язык: ${booking.language}`,
    ].join("\n")
  )

export type ChangeNotice = {
  title: string
  name: string
  phone: string
  doctor?: string
  time?: string
  newTime?: string
}

// Пациент сам изменил запись в кабинете.
export const notifyChange = ({ title, doctor, time, newTime, ...contact }: ChangeNotice): Promise<boolean> =>
  send(
    [
      title,
      "",
      ...contactLines(contact),
      ...(doctor ? [`Врач: ${escapeHtml(doctor)}`] : []),
      ...(time ? [`${newTime ? "Было" : "Время"}: ${escapeHtml(time)}`] : []),
      ...(newTime ? [`Стало: ${escapeHtml(newTime)}`] : []),
    ].join("\n")
  )
