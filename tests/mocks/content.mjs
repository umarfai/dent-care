// Поддельные таблицы контента и хранилище фото. Начинают с тех же данных, что и настоящая база.
// Права здесь намеренно не проверяются: тесты должны поймать пропущенную проверку в самом сайте.
import { readFileSync } from "node:fs"

const tables = JSON.parse(readFileSync(new URL("../../supabase/seed/content.json", import.meta.url), "utf8"))
tables.clinic[0].id = true

// Всё, что пытались изменить: по этому списку тесты видят, дошёл ли запрос до базы.
export const contentWrites = []

// Понимает только условия вида slug=eq.caries, других сайт не использует.
const matches = (row, params) =>
  [...params].every(([key, value]) => !value.startsWith("eq.") || String(row[key]) === value.slice(3))

const bySortKey = (a, b) => (a.position ?? 0) - (b.position ?? 0) || String(b.date ?? "").localeCompare(a.date ?? "")

// Возвращает [статус, ответ] или null, если это не запрос к контенту.
export const contentRoute = (request, body) => {
  const { pathname, searchParams } = new URL(request.url, "http://localhost")
  const { method } = request

  if (pathname === "/rest/v1/rpc/save_prices") {
    contentWrites.push({ table: "prices", method, body })
    tables.prices = [
      ...tables.prices.filter(({ id }) => ![...body.p_removed, ...body.p_items.map((item) => item.id)].includes(id)),
      ...body.p_items.map((item, index) => ({ ...item, service: body.p_service, position: index + 1 })),
    ]
    return [204]
  }
  if (method === "POST" && pathname.startsWith("/storage/v1/object/content/")) {
    contentWrites.push({ table: "storage", method, path: pathname, size: body.length })
    return [200, { Id: "test", Key: pathname }]
  }

  const table = pathname.replace("/rest/v1/", "")
  if (!Object.hasOwn(tables, table)) return null
  const found = tables[table].filter((row) => matches(row, searchParams))
  if (method === "GET") return [200, found.toSorted(bySortKey)]

  contentWrites.push({ table, method, body })
  if (method === "POST") {
    if (tables[table].some(({ slug }) => slug && slug === body.slug)) return [409, { code: "23505", message: "duplicate" }]
    tables[table].push({ ...(body.slug ? {} : { id: crypto.randomUUID() }), ...body })
    return [201]
  }
  if (method === "PATCH") found.forEach((row) => Object.assign(row, body))
  if (method === "DELETE") tables[table] = tables[table].filter((row) => !found.includes(row))
  return [200, found]
}
