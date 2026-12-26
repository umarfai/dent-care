import { expect, test } from "@playwright/test"

import { addDays, type CalendarData, freeDays, freeTimes, toClinicTime, toInstant, weekdayOf } from "@/lib/calendar"
import { isWorking, placeItems, visibleHours } from "@/lib/calendar-grid"

// Расчёт времени без браузера: одинаков для телефона и компьютера, поэтому проверяем один раз.
test.beforeEach(({ isMobile }) => test.skip(isMobile))

const doctor = "a"
const friday = "2026-12-25"
const now = toInstant("2026-12-20", "12:00")
const day = (weekday: number, extra = {}) => ({
  doctor,
  weekday,
  opens: "09:00",
  closes: "12:00",
  break_starts: null,
  break_ends: null,
  ...extra,
})
const data = (part: Partial<CalendarData> = {}): CalendarData => ({ hours: [day(5)], days_off: [], busy: [], ...part })

test("приём целиком помещается в рабочий день", () => {
  expect(freeTimes(data(), doctor, friday, 60, now)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00"])
  expect(freeTimes(data(), doctor, friday, 200, now)).toEqual([])
})

test("в выходной и в отпуск записаться нельзя", () => {
  expect(freeTimes(data(), doctor, "2026-12-26", 30, now)).toEqual([])
  const off = { id: "1", starts: "2026-12-24", ends: friday }
  expect(freeTimes(data({ days_off: [{ ...off, doctor }] }), doctor, friday, 30, now)).toEqual([])
  expect(freeTimes(data({ days_off: [{ ...off, doctor: null }] }), doctor, friday, 30, now)).toEqual([])
  // Отпуск другого врача не мешает, и после отпуска запись снова открыта.
  expect(freeTimes(data({ days_off: [{ ...off, doctor: "b" }] }), doctor, friday, 30, now)).toHaveLength(6)
  expect(freeTimes(data({ days_off: [{ ...off, doctor }] }), doctor, "2027-01-01", 30, now)).toHaveLength(6)
})

test("прошедшее и слишком близкое время не предлагается", () => {
  expect(freeTimes(data(), doctor, friday, 30, toInstant(friday, "09:45"))).toEqual(["11:00", "11:30"])
  expect(freeTimes(data(), doctor, friday, 30, toInstant(friday, "15:00"))).toEqual([])
  expect(freeTimes(data(), doctor, friday, 30, toInstant("2026-12-26", "08:00"))).toEqual([])
})

test("перерыв и чужая запись закрывают время", () => {
  const hours = [day(5, { break_starts: "10:00", break_ends: "10:30" })]
  const busy = [{ doctor, starts_at: "2026-12-25T06:00:00+00:00", ends_at: "2026-12-25T06:30:00+00:00" }]
  // 06:00 UTC - это 11:00 в Алматы.
  expect(freeTimes(data({ hours, busy }), doctor, friday, 30, now)).toEqual(["09:00", "09:30", "10:30", "11:30"])
  expect(freeTimes(data({ hours, busy }), doctor, friday, 60, now)).toEqual(["09:00"])
})

test("«любой врач» объединяет время и не показывает пустые дни", () => {
  const hours = [day(5), day(5, { doctor: "b", opens: "11:00", closes: "13:00" })]
  const days = freeDays(data({ hours }), [doctor, "b"], 60, now)
  expect(days.map(({ date }) => date)).toEqual([friday, "2027-01-01", "2027-01-08", "2027-01-15"])
  expect(days[0].times).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00"])
})

test("даты считаются по часам клиники", () => {
  expect(toClinicTime("2026-12-24T20:30:00Z")).toEqual({ date: friday, time: "01:30" })
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
  expect(weekdayOf("2026-12-27")).toBe(7)
})

test("сетка: одновременные записи делят ширину, остальные занимают весь столбец", () => {
  const at = (item: string, from: number, to: number) => ({ item, from, to })
  const placed = placeItems([at("в", 660, 690), at("а", 540, 600), at("б", 570, 630), at("г", 600, 630)])
  expect(placed.map(({ item, lane, lanes }) => [item, lane, lanes])).toEqual([
    ["а", 0, 2],
    ["б", 1, 2],
    ["г", 0, 2],
    ["в", 0, 1],
  ])
})

test("сетка: нерабочие клетки и видимые часы", () => {
  const friday = { doctor: "a", weekday: 5, opens: "09:00", closes: "18:00", break_starts: "13:00", break_ends: "14:00" }
  const calendar = { hours: [friday], days_off: [], busy: [] }
  const date = "2027-01-08"
  const working = [510, 540, 750, 780, 810, 840, 1050, 1080].filter((from) => isWorking(calendar, "a", date, from))
  expect(working).toEqual([540, 750, 840, 1050])
  const off = { id: "1", doctor: null, starts: date, ends: date }
  expect(isWorking({ ...calendar, days_off: [off] }, "a", date, 540)).toBe(false)
  expect(visibleHours(calendar, ["a"], [date], [])).toEqual({ from: 540, to: 1080 })
  // Запись вне рабочего времени тоже должна быть видна.
  expect(visibleHours(calendar, ["a"], [date], [{ from: 450, to: 480 }])).toEqual({ from: 420, to: 1080 })
  expect(visibleHours(calendar, [], [date], [])).toEqual({ from: 540, to: 1080 })
})
