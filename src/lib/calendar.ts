// Расчёт свободного времени. Чистые функции без базы: их же проверяют тесты (tests/calendar.spec.ts).
// Даты - "2026-12-25", время - "10:00", всегда по часам клиники (Алматы).

// С 2024 года весь Казахстан живёт по UTC+5 без перевода часов. Число надёжнее названия пояса:
// на старых телефонах и серверах справочник поясов ещё считает Алматы как UTC+6.
const utcOffset = "+05:00"
const offsetMs = 5 * 60 * 60 * 1000
const minuteMs = 60 * 1000
const dayMs = 24 * 60 * minuteMs

// Записаться можно на 30 дней вперёд, шаг - 30 минут, не позже чем за час до приёма.
export const daysAhead = 30
const slotStep = 30
const leadMinutes = 60

// На сколько дней вперёд админка показывает все записи сразу.
export const adminDaysAhead = 365

// Отменить и перенести запись в кабинете можно не позже чем за 24 часа. То же число - в базе (changeable_booking).
export const changeHours = 24

export type DoctorHours = {
  doctor: string
  weekday: number // 1 - понедельник, 7 - воскресенье
  opens: string
  closes: string
  break_starts: string | null
  break_ends: string | null
}
export type DayOff = { id: string; doctor: string | null; starts: string; ends: string }
export type CalendarData = {
  hours: DoctorHours[]
  days_off: DayOff[]
  busy: { doctor: string; starts_at: string; ends_at: string }[]
}
export type FreeDay = { date: string; times: string[] }

export const toInstant = (date: string, time: string) => new Date(`${date}T${time}:00${utcOffset}`)

// Момент времени -> дата и время на часах клиники.
export const toClinicTime = (instant: Date | string) => {
  const [date, time] = new Date(new Date(instant).getTime() + offsetMs).toISOString().split("T")
  return { date, time: time.slice(0, 5) }
}

export const addDays = (date: string, days: number) =>
  new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10)

// Понедельник той же недели.
export const mondayOf = (date: string) => addDays(date, 1 - weekdayOf(date))

export const weekdayOf = (date: string) => new Date(date).getUTCDay() || 7

// Открыта ли запись на эту дату.
export const isBookableDate = (date: string, now: Date) => {
  const today = toClinicTime(now).date
  return !Number.isNaN(Date.parse(date)) && date >= today && date <= addDays(today, daysAhead)
}

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))
export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`

export const isDayOff = (daysOff: DayOff[], doctor: string, date: string) =>
  daysOff.some((off) => (off.doctor === null || off.doctor === doctor) && off.starts <= date && date <= off.ends)

// Когда врач может начать приём такой длительности в этот день.
export const freeTimes = (
  { hours, days_off, busy }: CalendarData,
  doctor: string,
  date: string,
  minutes: number,
  now: Date
): string[] => {
  const day = hours.find((row) => row.doctor === doctor && row.weekday === weekdayOf(date))
  if (!day || isDayOff(days_off, doctor, date)) return []

  const taken = busy
    .filter((item) => item.doctor === doctor)
    .map((item) => [Date.parse(item.starts_at), Date.parse(item.ends_at)])
  if (day.break_starts && day.break_ends) {
    taken.push([toInstant(date, day.break_starts).getTime(), toInstant(date, day.break_ends).getTime()])
  }

  const times: string[] = []
  for (let start = toMinutes(day.opens); start + minutes <= toMinutes(day.closes); start += slotStep) {
    const from = toInstant(date, toTime(start)).getTime()
    const to = from + minutes * minuteMs
    if (from < now.getTime() + leadMinutes * minuteMs) continue
    if (taken.some(([takenFrom, takenTo]) => from < takenTo && takenFrom < to)) continue
    times.push(toTime(start))
  }
  return times
}

// Дни, в которые свободен хотя бы один из врачей, и время начала.
export const freeDays = (data: CalendarData, doctors: string[], minutes: number, now: Date): FreeDay[] => {
  const today = toClinicTime(now).date
  return Array.from({ length: daysAhead + 1 }, (_, index) => addDays(today, index))
    .map((date) => ({
      date,
      times: [...new Set(doctors.flatMap((doctor) => freeTimes(data, doctor, date, minutes, now)))].sort(),
    }))
    .filter(({ times }) => times.length > 0)
}
