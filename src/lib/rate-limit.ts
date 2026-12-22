import "server-only"

import { createHmac } from "node:crypto"
import { isIPv6 } from "node:net"

import { createSupabaseClient } from "./supabase"

// У одного абонента IPv6 миллиарды адресов с общим началом, поэтому считаем по первой половине (/64).
const networkOf = (ip: string) => {
  if (!isIPv6(ip) || ip.includes(".")) return ip
  const [head, tail] = ip.split("%")[0].split("::")
  const left = head ? head.split(":") : []
  const right = tail ? tail.split(":") : []
  const middle = tail === undefined ? [] : Array<string>(8 - left.length - right.length).fill("0")
  return [...left, ...middle, ...right]
    .slice(0, 4)
    .map((group) => parseInt(group, 16).toString(16))
    .join(":")
}

// Vercel сам записывает x-forwarded-for, подделать его посетитель не может.
// На другом хостинге это нужно проверить заново.
const clientIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown"

// Ключ ограничения. В базу попадает только необратимый отпечаток.
const take = async (key: string): Promise<boolean | null> => {
  const hash = createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "").update(key).digest("hex")
  const { data, error } = await createSupabaseClient().rpc("take_booking_attempt", { p_ip_hash: hash })
  if (error) {
    console.error("Лимит попыток не проверен, код ошибки:", error.code || "нет")
    return null
  }
  return data !== false
}

// false - с этого адреса уже отправлено 5 заявок за 10 минут (числа заданы в supabase/migrations).
// Если сама проверка сломалась, пропускаем заявку: потерять пациента хуже, чем получить спам.
export const takeBookingAttempt = async (headers: Headers): Promise<boolean> =>
  (await take(networkOf(clientIp(headers)))) ?? true

// Подбор пароля и кода из приложения: те же 5 попыток за 10 минут, но счёт отдельный от заявок.
// Если проверка сломалась, вход закрыт: здесь безопасность важнее удобства.
export const takeLoginAttempt = async (headers: Headers): Promise<boolean> =>
  (await take(`login:${networkOf(clientIp(headers))}`)) ?? false

export const takeCodeAttempt = async (userId: string): Promise<boolean> => (await take(`code:${userId}`)) ?? false

// Код для входа пациента. Считаем и адрес посетителя, и почту: иначе чужой ящик можно завалить письмами.
export const takeEmailAttempt = async (headers: Headers, email: string): Promise<boolean> =>
  ((await take(`mail-ip:${networkOf(clientIp(headers))}`)) ?? false) && ((await take(`mail:${email}`)) ?? false)

// Подбор кода из письма. Только по почте: адресов у злоумышленника может быть много.
export const takeEmailCodeAttempt = async (email: string): Promise<boolean> =>
  (await take(`mail-code:${email}`)) ?? false
