// Расчёты для сетки календаря в админке. Чистые функции: их проверяет tests/calendar.spec.ts.
import { type CalendarData, isDayOff, toMinutes, weekdayOf } from "./calendar"

// Одна клетка сетки - полчаса.
export const cellMinutes = 30
// Совсем короткую запись рисуем выше настоящей длины, иначе её не прочитать и не нажать.
const shortest = 20
const dayMinutes = 24 * 60

export type Placed<T> = { item: T; from: number; to: number; lane: number; lanes: number }

// Записи, которые идут одновременно, делят ширину столбца. from и to - минуты от начала дня.
export const placeItems = <T>(items: { item: T; from: number; to: number }[]): Placed<T>[] => {
  const result: Placed<T>[] = []
  let group: Placed<T>[] = []
  let ends: number[] = []
  const closeGroup = () => {
    for (const placed of group) placed.lanes = ends.length
    group = []
    ends = []
  }
  for (const { item, from, to: realTo } of items.toSorted((a, b) => a.from - b.from || a.to - b.to)) {
    const to = Math.max(realTo, from + shortest)
    if (ends.every((end) => end <= from)) closeGroup()
    const free = ends.findIndex((end) => end <= from)
    const lane = free === -1 ? ends.length : free
    ends[lane] = to
    const placed = { item, from, to, lane, lanes: 1 }
    group.push(placed)
    result.push(placed)
  }
  closeGroup()
  return result
}

// Принимает ли врач всю эту клетку: рабочие часы без перерыва и выходных.
export const isWorking = ({ hours, days_off }: CalendarData, doctor: string, date: string, from: number) => {
  const row = hours.find((item) => item.doctor === doctor && item.weekday === weekdayOf(date))
  if (!row || isDayOff(days_off, doctor, date)) return false
  const to = from + cellMinutes
  if (from < toMinutes(row.opens) || to > toMinutes(row.closes)) return false
  return !row.break_starts || !row.break_ends || to <= toMinutes(row.break_starts) || from >= toMinutes(row.break_ends)
}

// Какие часы показать: рабочее время врачей и все записи, даже если они вне рабочего времени.
export const visibleHours = (data: CalendarData, doctors: string[], dates: string[], items: { from: number; to: number }[]) => {
  const weekdays = dates.map(weekdayOf)
  const rows = data.hours.filter((row) => doctors.includes(row.doctor) && weekdays.includes(row.weekday))
  const starts = [...rows.map((row) => toMinutes(row.opens)), ...items.map(({ from }) => from)]
  const ends = [...rows.map((row) => toMinutes(row.closes)), ...items.map(({ to }) => to)]
  if (starts.length === 0) return { from: 9 * 60, to: 18 * 60 }
  return {
    from: Math.floor(Math.min(...starts) / 60) * 60,
    to: Math.min(dayMinutes, Math.ceil(Math.max(...ends) / 60) * 60),
  }
}
