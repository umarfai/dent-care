import { readdirSync, readFileSync } from "node:fs"

import { PGlite } from "@electric-sql/pglite"
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist"
import { expect, test } from "@playwright/test"

import type { CalendarData } from "@/lib/calendar"

import seed from "../supabase/seed/content.json"

// Настоящий PostgreSQL внутри теста: проверяет сами миграции, запреты и права, а не поддельную базу.
test.describe.configure({ mode: "serial" })
test.beforeEach(({ isMobile }) => test.skip(isMobile))

const adminId = "00000000-0000-4000-8000-000000000001"
const doctor = "elena-kim"
let db: PGlite

// То, что в Supabase есть с самого начала.
const supabaseStub = `
  create role anon; create role authenticated; create role service_role bypassrls;
  create schema extensions; create schema auth; create schema storage;
  grant usage on schema auth, extensions, public to anon, authenticated, service_role;
  create table auth.users (id uuid primary key);
  create function auth.jwt() returns jsonb language sql stable as
    $$ select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
  create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
  create table storage.buckets (id text, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (bucket_id text);
`

// Выполняет запрос с правами роли, как это делает Supabase.
const as = async <T>(role: string, aal: string, sql: string, params: unknown[] = [], sub = adminId, method = "") => {
  await db.query("select set_config('request.jwt.claims', $1, false)", [
    aal ? JSON.stringify({ sub, aal, email: "admin@example.com", amr: [{ method, timestamp: 1 }] }) : "",
  ])
  await db.exec(`set role ${role}`)
  try {
    return (await db.query<T>(sql, params)).rows
  } finally {
    await db.exec("reset role")
  }
}
const asSite = <T>(sql: string, params?: unknown[]) => as<T>("service_role", "", sql, params)
const asAdmin = <T>(sql: string, params?: unknown[]) => as<T>("authenticated", "aal1", sql, params, adminId, "password")

const patientA = "00000000-0000-4000-8000-00000000000a"
const patientB = "00000000-0000-4000-8000-00000000000b"
const asPatient = <T>(sub: string, sql: string, params?: unknown[]) =>
  as<T>("authenticated", "aal1", sql, params, sub, "otp")

const book = (from: string, to: string, who = doctor) =>
  asSite<{ id: string }>(
    `insert into public.bookings (name, phone, locale, consent_at, doctor, starts_at, ends_at)
      values ('Тест', '+77010000000', 'ru', now(), $1, $2, $3) returning id`,
    [who, `2027-03-01T${from}:00+05:00`, `2027-03-01T${to}:00+05:00`]
  )
const overlap = { code: "23P01" }

test.beforeAll(async ({ isMobile }) => {
  if (isMobile) return
  db = await PGlite.create({ extensions: { btree_gist } })
  await db.exec(supabaseStub)
  const folder = new URL("../supabase/migrations/", `file://${__filename}`)
  for (const file of readdirSync(folder).sort()) await db.exec(readFileSync(new URL(file, folder), "utf8"))
  await db.query("insert into auth.users values ($1), ($2), ($3)", [adminId, patientA, patientB])
  await db.query("insert into public.admins (user_id) values ($1)", [adminId])
  for (const table of ["services", "doctors"] as const) {
    await asSite(`insert into public.${table} select * from jsonb_populate_recordset(null::public.${table}, $1)`, [
      JSON.stringify(seed[table]),
    ])
  }
})
test.afterAll(() => db?.close())

test("на одно время проходит только один запрос", async () => {
  const results = await Promise.allSettled([book("10:00", "11:00"), book("10:00", "11:00")])
  expect(results.map(({ status }) => status).sort()).toEqual(["fulfilled", "rejected"])
  expect(results.find(({ status }) => status === "rejected")).toMatchObject({ reason: overlap })

  await expect(book("10:30", "11:30")).rejects.toMatchObject(overlap)
  // Встык и к другому врачу - можно.
  await book("11:00", "12:00")
  await book("10:00", "11:00", "marat-abenov")
})

test("отмена освобождает время, вернуть запись поверх новой нельзя", async () => {
  const [{ id }] = await book("14:00", "15:00")
  await asAdmin("select public.update_booking($1, 'cancelled')", [id])
  await book("14:00", "15:00")
  await expect(asAdmin("select public.update_booking($1, 'confirmed')", [id])).rejects.toMatchObject(overlap)
})

test("заявка без времени по-прежнему принимается, а неполная запись - нет", async () => {
  const insert = "insert into public.bookings (name, phone, locale, consent_at"
  await asSite(`${insert}) values ('Тест', '+77010000000', 'ru', now()), ('Тест', '+77010000000', 'ru', now())`)
  await expect(
    asSite(`${insert}, doctor) values ('Тест', '+77010000000', 'ru', now(), '${doctor}')`)
  ).rejects.toMatchObject({ code: "23514" })
  // Без согласия запись с сайта не сохраняется.
  await expect(asSite(`${insert}) values ('Тест', '+77010000000', 'ru', null)`)).rejects.toMatchObject({ code: "23514" })
})

test("ручная запись, расписание и отпуск попадают в базу и в журнал", async () => {
  const create = "select public.admin_create_booking('Тест', '+77010000000', null, $1, $2, $3, '')"
  await asAdmin(create, [doctor, "2027-03-01T16:00:00+05:00", "2027-03-01T17:00:00+05:00"])
  await expect(
    asAdmin(create, [doctor, "2027-03-01T16:30:00+05:00", "2027-03-01T17:30:00+05:00"])
  ).rejects.toMatchObject(overlap)

  // Пол можно указать, но только м или ж.
  const withGender = "select public.admin_create_booking('Тест', '+77010000000', null, $1, $2, $3, '', $4) as id"
  const evening = [doctor, "2027-04-01T16:00:00+05:00", "2027-04-01T17:00:00+05:00"]
  await expect(asAdmin(withGender, [...evening, "x"])).rejects.toMatchObject({ code: "23514" })
  const [{ id }] = await asAdmin<{ id: string }>(withGender, [...evening, "f"])
  expect(await asAdmin("select gender from public.bookings where id = $1", [id])).toEqual([{ gender: "f" }])

  const hours = { weekday: 1, opens: "09:00", closes: "18:00", break_starts: null, break_ends: null }
  await asAdmin("select public.save_doctor_hours($1, $2)", [doctor, JSON.stringify([hours])])
  await asAdmin("insert into public.days_off (doctor, starts, ends) values (null, '2027-03-08', '2027-03-08')")

  const [{ data }] = await asSite<{ data: CalendarData }>(
    "select public.calendar_data($1, '2027-03-01', '2027-03-31') as data",
    [[doctor]]
  )
  expect(data.hours).toEqual([{ doctor, ...hours }])
  expect(data.days_off).toMatchObject([{ doctor: null, starts: "2027-03-08", ends: "2027-03-08" }])
  // 10:00, 11:00, 14:00 и ручная 16:00; отменённой здесь нет.
  expect(data.busy).toHaveLength(4)
  // Имён и телефонов в ответе для сайта нет.
  expect(JSON.stringify(data)).not.toContain("Тест")

  const log = await asAdmin<{ entity: string }>("select entity from public.audit_log")
  expect(log.map(({ entity }) => entity)).toEqual(expect.arrayContaining(["booking", "doctor_hours", "days_off"]))

  const list = await asAdmin<{ doctor: string }>("select * from public.list_bookings(p_limit => 100)")
  expect(list.filter((row) => row.doctor === doctor).length).toBeGreaterThan(0)
})

test("гостю и администратору, вошедшему не по паролю, календарь недоступен", async () => {
  const denied = { code: "42501" }
  const create = `select public.admin_create_booking('Тест', '+77010000000', null, '${doctor}', now(), now() + interval '1 hour', '')`
  for (const [role, aal] of [
    ["anon", ""],
    ["authenticated", "aal1"],
  ]) {
    await expect(as(role, aal, create)).rejects.toMatchObject(denied)
    await expect(as(role, aal, `select public.save_doctor_hours('${doctor}', '[]')`)).rejects.toMatchObject(denied)
    await expect(
      as(role, aal, "insert into public.days_off (starts, ends) values ('2027-01-01', '2027-01-01')")
    ).rejects.toMatchObject(denied)
  }
  await expect(as("anon", "", "select * from public.doctor_hours")).rejects.toMatchObject(denied)
  expect(await as("authenticated", "aal1", "select * from public.doctor_hours")).toEqual([])
  expect(await as("authenticated", "aal1", "select * from public.bookings")).toEqual([])
  // Код из письма открывает кабинет пациента, но не админку. Пароль без роли администратора тоже ничего не даёт.
  const isAdmin = async (sub: string, method: string) =>
    (await as<{ ok: boolean }>("authenticated", "aal1", "select public.is_admin() as ok", [], sub, method))[0].ok
  expect(await isAdmin(adminId, "password")).toBe(true)
  expect(await isAdmin(adminId, "otp")).toBe(false)
  expect(await isAdmin(patientB, "password")).toBe(false)
})

// Запись пациента через столько-то часов. Возвращает id.
const bookFor = async (patient: string, hours: number) => {
  const [{ id }] = await asSite<{ id: string }>(
    `insert into public.bookings (name, phone, locale, consent_at, service, doctor, starts_at, ends_at, note, patient_id)
      values ('Тест', '+77010000000', 'ru', now(), 'caries', 'aigerim-nurlanova', now() + make_interval(hours => $1),
        now() + make_interval(hours => $1, mins => 30), 'секрет администратора', $2) returning id`,
    [hours, patient]
  )
  return id
}
const statusOf = async (id: string) =>
  (await asAdmin<{ status: string }>("select status from public.bookings where id = $1", [id]))[0]?.status
const notFound = { code: "P0002" }
const denied = { code: "42501" }
const move = "select public.move_patient_booking($1, $2, now() + interval '90 hours', now() + interval '91 hours')"

test("пациент видит и меняет только свои записи", async () => {
  const mine = await bookFor(patientA, 50)
  const other = await bookFor(patientB, 52)

  const list = await asPatient<{ id: string }>(patientA, "select * from public.my_bookings()")
  expect(list.map(({ id }) => id)).toEqual([mine])
  expect(JSON.stringify(list)).not.toContain("секрет")
  // Напрямую таблица закрыта, и функции админки пациенту ничего не дают.
  expect(await asPatient(patientA, "select * from public.bookings")).toEqual([])
  expect(await asPatient(patientA, "select * from public.list_bookings()")).toEqual([])
  expect(await asPatient(patientA, "select * from public.audit_log")).toEqual([])
  await expect(asPatient(patientA, "select public.update_booking($1, 'done')", [mine])).rejects.toMatchObject(denied)
  await expect(asPatient(patientA, "update public.bookings set status = 'done'")).rejects.toMatchObject(denied)

  await expect(asPatient(patientA, "select public.cancel_my_booking($1)", [other])).rejects.toMatchObject(notFound)
  await expect(asSite(move, [patientA, other])).rejects.toMatchObject(notFound)
  // Перенос проверяет рабочие часы на сервере сайта, поэтому сам пациент функцию вызвать не может.
  await expect(asPatient(patientA, move, [patientA, mine])).rejects.toMatchObject(denied)
  expect(await statusOf(other)).toBe("new")

  await asAdmin("select public.update_booking($1, 'confirmed')", [mine])
  await asSite(move, [patientA, mine])
  expect(await statusOf(mine)).toBe("new")
  await asPatient(patientA, "select public.cancel_my_booking($1)", [mine])
  expect(await statusOf(mine)).toBe("cancelled")
  await expect(asPatient(patientA, "select public.cancel_my_booking($1)", [mine])).rejects.toMatchObject(notFound)
})

test("пациент убирает из кабинета только свою прошлую или отменённую запись", async () => {
  const hide = "select public.hide_my_booking($1)"
  const visible = async (patient: string) =>
    (await asPatient<{ id: string }>(patient, "select id from public.my_bookings()")).map(({ id }) => id)
  const cancelled = await bookFor(patientA, 100)
  const past = await bookFor(patientA, -100)

  await expect(asPatient(patientA, hide, [cancelled])).rejects.toMatchObject(notFound)
  await asPatient(patientA, "select public.cancel_my_booking($1)", [cancelled])
  await expect(asPatient(patientB, hide, [cancelled])).rejects.toMatchObject(notFound)
  await expect(as("anon", "", hide, [cancelled])).rejects.toMatchObject(denied)
  expect(await visible(patientA)).toEqual(expect.arrayContaining([cancelled, past]))

  await asPatient(patientA, hide, [cancelled])
  await asPatient(patientA, hide, [past])
  expect(await visible(patientA)).not.toContain(cancelled)
  expect(await visible(patientA)).not.toContain(past)
  // У администратора запись осталась. Если он вернёт её в работу, пациент снова её увидит.
  expect(await statusOf(cancelled)).toBe("cancelled")
  await asAdmin("select public.update_booking($1, 'confirmed')", [cancelled])
  expect(await visible(patientA)).toContain(cancelled)
  await asPatient(patientA, "select public.cancel_my_booking($1)", [cancelled])
})

test("за сутки до приёма отменить и перенести нельзя", async () => {
  const soon = await bookFor(patientA, 23)
  await expect(asPatient(patientA, "select public.cancel_my_booking($1)", [soon])).rejects.toMatchObject({ code: "DC024" })
  await expect(asSite(move, [patientA, soon])).rejects.toMatchObject({ code: "DC024" })
  expect(await statusOf(soon)).toBe("new")
})

test("профиль виден только владельцу, вход с паролем кабинет не открывает", async () => {
  const insert = "insert into public.patients (user_id, name, phone) values ($1, 'Тест', '+77010000000')"
  await asPatient(patientA, insert, [patientA])
  await expect(asPatient(patientA, insert, [patientB])).rejects.toMatchObject(denied)
  expect(await asPatient(patientB, "select * from public.patients")).toEqual([])
  await expect(asPatient(patientA, "update public.patients set user_id = $1", [patientB])).rejects.toMatchObject(denied)

  const withPassword = <T>(sql: string) => as<T>("authenticated", "aal1", sql, [], patientA, "password")
  expect(await withPassword("select * from public.patients")).toEqual([])
  expect(await withPassword("select * from public.my_bookings()")).toEqual([])
  await expect(withPassword("select public.delete_my_data()")).rejects.toMatchObject(denied)
  for (const sql of ["select public.my_bookings()", "select * from public.patients", "select public.delete_my_data()"]) {
    await expect(as("anon", "", sql)).rejects.toMatchObject(denied)
  }
})

test("удаление стирает данные только этого пациента", async () => {
  await bookFor(patientA, 70)
  const other = await bookFor(patientB, 72)
  const [{ upcoming }] = await asPatient<{ upcoming: { phone: string }[] }>(
    patientA,
    "select public.delete_my_data() as upcoming"
  )
  // Запись через 23 часа и через 70: обе ещё предстоят, отменённой в списке нет.
  expect(upcoming).toHaveLength(2)
  expect(await asPatient(patientA, "select * from public.my_bookings()")).toEqual([])
  expect(await asPatient(patientA, "select * from public.patients")).toEqual([])
  expect(await statusOf(other)).toBe("new")

  // В журнале остаётся след без имени и телефона.
  const log = await asAdmin("select * from public.audit_log where details ->> 'by' = 'patient'")
  expect(log.length).toBeGreaterThan(0)
  expect(JSON.stringify(log)).not.toMatch(/Тест|7010000000/)

  // Администратор, вошедший по коду, свой доступ к админке так не удалит.
  await expect(asPatient(adminId, "select public.delete_my_data()")).rejects.toMatchObject(denied)
})
