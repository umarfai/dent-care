// Поддельный кабинет пациента. Настоящие права в базе проверяет tests/database.spec.ts.
import { appointments, moveAppointment } from "./calendar.mjs"

const profiles = new Map()
export const deletedUsers = []
const active = ({ status }) => status === "new" || status === "confirmed"
const localized = (value) => (value ? { ru: `Название ${value}`, kk: `Атауы ${value}` } : null)
const summary = ({ name, phone, doctor = null, starts_at = null }) => ({ name, phone, doctor, starts_at })
const missing = [400, { code: "P0002", message: "Запись не найдена" }]
const late = [400, { code: "DC024", message: "Меньше 24 часов до приёма" }]

// bookings - заявки «перезвоните мне» и записи, appointments - записи на точное время.
export const patientRoute = (request, body, user, bookings) => {
  const { pathname } = new URL(request.url, "http://localhost")
  const route = `${request.method} ${pathname.replace("/rest/v1", "")}`
  const rows = () => [...appointments, ...bookings.filter(({ doctor }) => !doctor)]
  const find = (id, patient) => {
    const item = rows().find((row) => row.id === id && row.patient_id && row.patient_id === patient && active(row))
    if (!item) return { refusal: missing }
    if (item.starts_at && Date.parse(item.starts_at) < Date.now() + 24 * 60 * 60 * 1000) return { refusal: late }
    return { item }
  }

  if (route === "GET /patients") {
    const profile = user && profiles.get(user.id)
    return [200, profile ? [profile] : []]
  }
  if (route === "POST /patients") {
    if (!user || body.user_id !== user.id) return [403, { code: "42501", message: "RLS" }]
    profiles.set(user.id, { name: body.name, phone: body.phone })
    return [201]
  }
  if (route === "POST /rpc/my_bookings") {
    const mine = rows().filter((row) => user && row.patient_id === user.id && !row.hidden)
    return [
      200,
      mine
        .map((row) => ({
          id: row.id,
          created_at: "2026-12-22T08:30:00+00:00",
          status: row.status,
          preferred_time: null,
          starts_at: row.starts_at ?? null,
          ends_at: row.ends_at ?? null,
          service: row.service,
          service_title: localized(row.service),
          doctor: row.doctor ?? null,
          doctor_name: localized(row.doctor),
        }))
        .toSorted((a, b) => (b.starts_at ?? b.created_at).localeCompare(a.starts_at ?? a.created_at)),
    ]
  }
  if (route === "POST /rpc/cancel_my_booking") {
    const { item, refusal } = find(body.p_id, user?.id)
    if (refusal) return refusal
    item.status = "cancelled"
    return [200, summary(item)]
  }
  if (route === "POST /rpc/hide_my_booking") {
    const item = rows().find((row) => row.id === body.p_id && user && row.patient_id === user.id && !active(row))
    if (!item) return missing
    item.hidden = true
    return [204]
  }
  if (route === "POST /rpc/move_patient_booking") {
    const { item, refusal } = find(body.p_id, body.p_patient)
    if (refusal) return refusal
    const before = summary(item)
    return moveAppointment(item, body.p_starts_at, body.p_ends_at) ?? [200, before]
  }
  if (route === "POST /rpc/delete_my_data") {
    if (!user) return [403, { code: "42501", message: "Нет доступа" }]
    const mine = rows().filter((row) => row.patient_id === user.id)
    for (const list of [appointments, bookings]) {
      list.splice(0, list.length, ...list.filter((row) => row.patient_id !== user.id))
    }
    profiles.delete(user.id)
    return [200, mine.filter(active).map(summary)]
  }
  return null
}
