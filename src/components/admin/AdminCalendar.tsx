"use client"

import { useEffect, useRef, useState, useTransition } from "react"

import { updateBooking } from "@/app/actions/admin"
import { getCalendar } from "@/app/actions/calendar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { bookingsText, calendarText as text, statusLabels } from "@/content/admin"
import type { Appointment, CalendarPage } from "@/lib/admin-calendar"
import type { BookingStatus } from "@/lib/admin-validation"
import { addDays, adminDaysAhead, isDayOff, toClinicTime, weekdayOf } from "@/lib/calendar"
import { formatDay } from "@/lib/format"
import { formatPhone } from "@/lib/phone"
import { cn } from "@/lib/utils"

import { SelectField, TextField } from "./fields"
import { type AddedBooking, type CalendarService, ManualBookingForm } from "./ManualBookingForm"

type Doctor = { slug: string; name: string; hidden: boolean }
type View = "all" | "day" | "week"

type AdminCalendarProps = { today: string; firstPage: CalendarPage; doctors: Doctor[]; services: CalendarService[] }

// Все записи и день: столбец на каждого врача. Неделя: столбец на каждый день. На телефоне столбцы идут друг под другом.
export function AdminCalendar({ today, firstPage, doctors, services }: AdminCalendarProps) {
  const [view, setView] = useState<View>("all")
  const [date, setDate] = useState(today)
  const [doctor, setDoctor] = useState("")
  const [page, setPage] = useState(firstPage)
  // Записанные за это посещение: новая запись может быть на другой день, чем открыт в календаре.
  const [added, setAdded] = useState<AddedBooking[]>([])
  // Карточка, к которой перешли кнопкой «Показать в календаре».
  const [focused, setFocused] = useState<AddedBooking | null>(null)
  const focusedRef = useRef<HTMLElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (focused) focusedRef.current?.scrollIntoView({ block: "center" })
  }, [focused])

  const mondayOf = (value: string) => addDays(value, 1 - weekdayOf(value))
  const names = new Map(doctors.map(({ slug, name }) => [slug, name]))
  const titles = new Map(services.map(({ slug, title }) => [slug, title]))

  const fetchPage = async (nextView: View, nextDate: string) => {
    const from = nextView === "week" ? mondayOf(nextDate) : nextDate
    const to = addDays(from, { all: adminDaysAhead, day: 0, week: 6 }[nextView])
    const result = await getCalendar(doctors.map(({ slug }) => slug), from, to).catch(() => "failed" as const)
    if (typeof result === "string") return setError(bookingsText.errors[result])
    setError(null)
    setView(nextView)
    setDate(nextDate)
    setPage(result)
  }
  const show = (nextView: View, nextDate: string) => {
    // Поле даты можно очистить: тогда остаёмся на прежнем дне.
    if (nextDate) startTransition(() => fetchPage(nextView, nextDate))
  }

  // У врача не бывает двух записей на одно время, поэтому этого достаточно.
  const isSame = (item: AddedBooking, { doctor: slug, starts_at }: Appointment) => {
    const start = toClinicTime(starts_at)
    return slug === item.doctor && start.date === item.date && start.time === item.time
  }
  // Показываем все записи, а не один день: иначе остальные пропали бы с экрана.
  const showAdded = (item: AddedBooking) =>
    startTransition(async () => {
      await fetchPage("all", item.date < today ? item.date : today)
      setDoctor("")
      setFocused({ ...item })
    })

  const setStatus = (id: string, status: BookingStatus) => {
    if (status === "cancelled" && !window.confirm(text.cancelConfirm)) return
    const cancelled = page.appointments.find((item) => item.id === id)
    startTransition(async () => {
      const result = await updateBooking({ id, status, note: null }).catch(() => "failed" as const)
      if (typeof result === "string") return setError(bookingsText.errors[result])
      if (status === "cancelled") setAdded((list) => list.filter((item) => !cancelled || !isSame(item, cancelled)))
      await fetchPage(view, date)
    })
  }

  const hoursOf = (slug: string, day: string) => {
    if (isDayOff(page.data.days_off, slug, day)) return text.dayOff
    const row = page.data.hours.find((item) => item.doctor === slug && item.weekday === weekdayOf(day))
    return row ? `${row.opens}–${row.closes}` : text.notWorking
  }

  const appointments = page.appointments
    .filter((item) => !doctor || item.doctor === doctor)
    .map((item) => ({ ...item, start: toClinicTime(item.starts_at), end: toClinicTime(item.ends_at) }))
  const columns =
    view !== "week"
      ? doctors
          .filter(({ slug, hidden }) =>
            doctor ? slug === doctor : !hidden || appointments.some((item) => item.doctor === slug)
          )
          .map(({ slug, name }) => ({
            key: slug,
            title: name,
            subtitle: view === "day" ? hoursOf(slug, date) : "",
            items: appointments.filter((item) => item.doctor === slug),
          }))
      : Array.from({ length: 7 }, (_, index) => addDays(mondayOf(date), index)).map((day) => ({
          key: day,
          title: formatDay(day, "ru"),
          subtitle: doctor ? hoursOf(doctor, day) : "",
          items: appointments.filter((item) => item.start.date === day),
        }))

  const createdText = (instant: string) => {
    const created = toClinicTime(instant)
    return `${formatDay(created.date, "ru")}, ${created.time}`
  }

  const card = (item: Appointment & { start: { date: string; time: string }; end: { time: string } }) => (
    <article
      ref={focused && isSame(focused, item) ? focusedRef : undefined}
      aria-label={item.name}
      className={cn(
        "flex flex-col gap-2 rounded-xl border border-border p-3",
        focused && isSame(focused, item) && "border-primary ring-2 ring-primary"
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold">
          {formatDay(item.start.date, "ru")}, {item.start.time}–{item.end.time}
        </span>
        <Badge variant={item.status === "new" ? "warm" : "secondary"}>{statusLabels[item.status]}</Badge>
      </div>
      <h3 className="font-semibold break-words">{item.name}</h3>
      <a href={`tel:${item.phone}`} className="w-fit py-1 text-primary underline underline-offset-4">
        {formatPhone(item.phone.slice(2))}
      </a>
      {item.gender ? (
        <p className="text-sm">
          {text.gender}: {text.genders[item.gender].toLowerCase()}
        </p>
      ) : null}
      {item.service ? <p className="text-sm">{titles.get(item.service) ?? item.service}</p> : null}
      {view === "week" && !doctor ? (
        <p className="text-sm text-muted-foreground">{names.get(item.doctor) ?? item.doctor}</p>
      ) : null}
      {item.note ? <p className="text-sm break-words whitespace-pre-line">{item.note}</p> : null}
      <p className="text-sm text-muted-foreground">
        {text.createdAt}: {createdText(item.created_at)}
      </p>
      <div className="flex flex-wrap gap-2">
        {item.status === "new" ? (
          <Button variant="secondary" disabled={pending} onClick={() => setStatus(item.id, "confirmed")}>
            {text.confirm}
          </Button>
        ) : null}
        {item.status !== "done" ? (
          <Button variant="destructive" disabled={pending} onClick={() => setStatus(item.id, "cancelled")}>
            {text.cancel}
          </Button>
        ) : null}
      </div>
    </article>
  )

  const step = view === "day" ? 1 : 7
  return (
    <>
      <div className="grid items-end gap-4 rounded-2xl bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
        <SelectField label={text.view} value={view} options={text.views} onChange={(next) => show(next, date)} />
        <TextField label={text.date} type="date" value={date} onChange={(next) => show(view, next)} />
        <SelectField
          label={text.doctor}
          value={doctor}
          options={{ "": text.allDoctors, ...Object.fromEntries(names) }}
          onChange={setDoctor}
        />
        {view !== "all" ? (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={pending} onClick={() => show(view, addDays(date, -step))}>
              {text.previous}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => show(view, addDays(date, step))}>
              {text.next}
            </Button>
          </div>
        ) : null}
      </div>

      <details className="rounded-2xl bg-card shadow-soft">
        <summary className="flex min-h-11 cursor-pointer items-center px-4 py-3 text-lg font-bold md:px-6">
          {text.newTitle}
        </summary>
        {doctors.length > 0 ? (
          <ManualBookingForm
            date={date}
            doctors={doctors}
            services={services}
            refreshKey={page}
            onSaved={(booking) => {
              setAdded((list) => [booking, ...list])
              // Режим и дату не меняем: иначе прежние записи пропали бы с экрана.
              show(view, date)
            }}
          />
        ) : null}
      </details>

      {added.length > 0 ? (
        <section aria-label={text.added} className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft md:p-6">
          <h2 className="text-lg font-bold">{text.added}</h2>
          <ul className="flex flex-col gap-3">
            {added.map((item) => (
              <li
                key={`${item.doctor} ${item.date} ${item.time}`}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3"
              >
                <p className="min-w-0 break-words">
                  <span className="font-semibold">{item.name}</span>
                  <br />
                  {names.get(item.doctor) ?? item.doctor}, {formatDay(item.date, "ru")}, {item.time}
                </p>
                <Button variant="outline" disabled={pending} onClick={() => showAdded(item)}>
                  {text.showAdded}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {error}
        </p>
      ) : null}

      <div
        aria-busy={pending}
        className={
          view !== "week"
            ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
            : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        }
      >
        {columns.map(({ key, title, subtitle, items }) => (
          <section key={key} aria-label={title} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft">
            <div>
              <h2 className="font-bold">{title}</h2>
              {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
            </div>
            {items.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {items.map((item) => (
                  <li key={item.id}>{card(item)}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{text.empty}</p>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
