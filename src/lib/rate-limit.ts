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

// false - с этого адреса уже отправлено 5 заявок за 10 минут (числа заданы в supabase/migrations).
// Если сама проверка сломалась, пропускаем заявку: потерять пациента хуже, чем получить спам.
export const takeBookingAttempt = async (headers: Headers): Promise<boolean> => {
  const ipHash = createHmac("sha256", process.env.SUPABASE_SECRET_KEY ?? "")
    .update(networkOf(clientIp(headers)))
    .digest("hex")

  const { data, error } = await createSupabaseClient().rpc("take_booking_attempt", { p_ip_hash: ipHash })
  if (error) {
    console.error("Лимит заявок не проверен, код ошибки:", error.code || "нет")
    return true
  }
  return data !== false
}
