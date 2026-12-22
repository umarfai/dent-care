// Загружает начальные данные из supabase/seed/content.json в пустую базу.
// Запуск: npm run content:import. Таблицу, где уже есть строки, не трогает: правки из админки не пропадут.
import { readFile } from "node:fs/promises"

import { createClient } from "@supabase/supabase-js"

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Заполните SUPABASE_URL и SUPABASE_SECRET_KEY в .env.local")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } })
const seed = JSON.parse(await readFile(new URL("../supabase/seed/content.json", import.meta.url), "utf8"))

const check = (table, { data, error }) => {
  if (!error) return data
  console.error(`${table}: ошибка ${error.code || ""} ${error.message}`)
  console.error("Проверьте, что миграция 20261222030000_content.sql выполнена в Supabase.")
  process.exit(1)
}

// Порядок важен: цены ссылаются на услуги.
for (const table of ["services", "prices", "doctors", "reviews", "clinic"]) {
  const existing = check(table, await supabase.from(table).select().limit(1))
  if (existing.length > 0) {
    console.log(`${table}: данные уже есть, пропускаю`)
    continue
  }
  check(table, await supabase.from(table).insert(seed[table]))
  console.log(`${table}: загружено строк - ${seed[table].length}`)
}
