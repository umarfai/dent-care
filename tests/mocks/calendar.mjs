// Поддельный календарь: рабочие часы, выходные и записи на точное время.
// Настоящий запрет пересечений в базе проверяет tests/database.spec.ts.
const allWeek = (doctor) =>
  [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    doctor,
    weekday,
    opens: "09:00",
    closes: "18:00",
    break_starts: "13:00",
    break_ends: "14:00",
  }))

let hours = ["aigerim-nurlanova", "daniyar-seitkali", "elena-kim", "marat-abenov"].flatMap(allWeek)
let daysOff = []
export const appointments = []

const taken = [409, { code: "23P01", message: "conflicting key value violates exclusion constraint" }]
const overlapsWith = (other, item) =>
  other.status !== "cancelled" &&
  other.doctor === item.doctor &&
  Date.parse(other.starts_at) < Date.parse(item.ends_at) &&
  Date.parse(item.starts_at) < Date.parse(other.ends_at)
const overlaps = (item) => appointments.some((other) => other !== item && overlapsWith(other, item))

// Возвращает ответ с отказом или null, если время свободно и запись добавлена.
export const addAppointment = (fields) => {
  const item = { id: crypto.randomUUID(), status: "new", note: "", gender: null, created_at: new Date().toISOString(), ...fields }
  if (overlaps(item)) return taken
  appointments.push(item)
  return null
}

// Переносит запись. Возвращает ответ с отказом или null.
export const moveAppointment = (item, starts_at, ends_at) => {
  if (appointments.some((other) => other.id !== item.id && overlapsWith(other, { ...item, starts_at, ends_at }))) {
    return taken
  }
  Object.assign(item, { starts_at, ends_at, status: "new" })
  return null
}

export const calendarRoute = (request, body) => {
  const { pathname, searchParams } = new URL(request.url, "http://localhost")
  const route = `${request.method} ${pathname.replace("/rest/v1", "")}`

  if (route === "POST /rpc/calendar_data") {
    const mine = ({ doctor }) => body.p_doctors.includes(doctor)
    return [
      200,
      {
        hours: hours.filter(mine),
        days_off: daysOff.filter((off) => (off.doctor === null || mine(off)) && off.ends >= body.p_from),
        busy: appointments.filter((item) => mine(item) && item.status !== "cancelled"),
      },
    ]
  }
  if (route === "GET /bookings") {
    const [from, to] = searchParams.getAll("starts_at").map((value) => Date.parse(value.slice(4)))
    return [
      200,
      appointments
        .filter(({ status, starts_at: at }) => status !== "cancelled" && Date.parse(at) >= from && Date.parse(at) <= to)
        .toSorted((a, b) => a.starts_at.localeCompare(b.starts_at)),
    ]
  }
  if (route === "POST /rpc/admin_create_booking") {
    const fields = Object.fromEntries(Object.entries(body).map(([key, value]) => [key.replace("p_", ""), value]))
    return addAppointment({ ...fields, status: "confirmed", source: "admin" }) ?? [200, crypto.randomUUID()]
  }
  if (route === "POST /rpc/update_booking") {
    const item = appointments.find(({ id }) => id === body.p_id)
    if (!item) return null
    if (body.p_status !== "cancelled" && item.status === "cancelled" && overlaps(item)) return taken
    item.status = body.p_status ?? item.status
    return [204]
  }
  if (route === "POST /rpc/save_doctor_hours") {
    hours = [
      ...hours.filter(({ doctor }) => doctor !== body.p_doctor),
      ...body.p_hours.map((day) => ({ doctor: body.p_doctor, ...day })),
    ]
    return [204]
  }
  if (route === "POST /days_off") {
    daysOff.push({ id: crypto.randomUUID(), ...body })
    return [201]
  }
  if (route === "DELETE /days_off") {
    daysOff = daysOff.filter(({ id }) => `eq.${id}` !== searchParams.get("id"))
    return [204]
  }
  return null
}
