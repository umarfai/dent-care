"use client"

import { useEffect, useRef, useState, useTransition } from "react"
import { ChevronLeft, ChevronRight, Plus } from "lucide-react"

import { updateBooking } from "@/app/actions/admin"
import { getCalendar } from "@/app/actions/calendar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { bookingsText, calendarText as text, statusLabels } from "@/content/admin"
import type { Appointment, CalendarPage } from "@/lib/admin-calendar"
import type { BookingStatus } from "@/lib/admin-validation"
import { addDays, adminDaysAhead, freeTimes, isDayOff, mondayOf, toClinicTime, weekdayOf } from "@/lib/calendar"
import { cellMinutes, isWorking, visibleHours } from "@/lib/calendar-grid"
import { formatDay, formatWeek } from "@/lib/format"
import { cn } from "@/lib/utils"

import { AppointmentDetails } from "./AppointmentDetails"
import { CalendarGrid, type GridColumn, spanOf } from "./CalendarGrid"
import { SelectField, TextField } from "./fields"
import { type AddedBooking, type BookingSlot, type CalendarService, ManualBookingForm } from "./ManualBookingForm"

type Doctor = { slug: string; name: string; hidden: boolean }
type View = "day" | "week"

type AdminCalendarProps = {
  today: string
  firstWeek: CalendarPage
  firstUpcoming: Appointment[]
  doctors: Doctor[]
  services: CalendarService[]
}

// Цвет записи - по врачу. Врачей больше, чем цветов: цвета повторяются.
const colors = [
  "border-teal-600 bg-teal-100 text-teal-950 dark:border-teal-400 dark:bg-teal-900 dark:text-teal-50",
  "border-blue-600 bg-blue-100 text-blue-950 dark:border-blue-400 dark:bg-blue-900 dark:text-blue-50",
  "border-violet-600 bg-violet-100 text-violet-950 dark:border-violet-400 dark:bg-violet-900 dark:text-violet-50",
  "border-orange-600 bg-orange-100 text-orange-950 dark:border-orange-400 dark:bg-orange-900 dark:text-orange-50",
  "border-pink-600 bg-pink-100 text-pink-950 dark:border-pink-400 dark:bg-pink-900 dark:text-pink-50",
  "border-lime-600 bg-lime-100 text-lime-950 dark:border-lime-400 dark:bg-lime-900 dark:text-lime-50",
]
const listStep = 10

// Сетка дня (столбец на врача) или недели (столбец на день), под ней список всех предстоящих записей.
export function AdminCalendar({ today, firstWeek, firstUpcoming, doctors, services }: AdminCalendarProps) {
  const [view, setView] = useState<View>("day")
  const [date, setDate] = useState(today)
  const [doctor, setDoctor] = useState("")
  // Загружаем всегда целую неделю: переход между днём и неделей идёт без ожидания.
  const [week, setWeek] = useState(firstWeek)
  // Список не зависит от открытого дня, поэтому записи на другие дни всегда на экране.
  const [upcoming, setUpcoming] = useState(firstUpcoming)
  const [listSize, setListSize] = useState(listStep)
  const [slot, setSlot] = useState<BookingSlot | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [added, setAdded] = useState<AddedBooking | null>(null)
  // Запись, к которой перешли из списка: обводим рамкой и прокручиваем к ней.
  const [focused, setFocused] = useState<AddedBooking | null>(null)
  const focusedRef = useRef<HTMLButtonElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  useEffect(() => {
    if (focused) focusedRef.current?.scrollIntoView({ block: "center", inline: "center" })
  }, [focused])

  const slugs = doctors.map(({ slug }) => slug)
  const names = new Map(doctors.map(({ slug, name }) => [slug, name]))
  const titles = new Map(services.map(({ slug, title }) => [slug, title]))
  const nameOf = (slug: string) => names.get(slug) ?? slug
  const serviceOf = (item: Appointment) => (item.service ? (titles.get(item.service) ?? item.service) : "")
  const colorOf = (slug: string) => colors[Math.max(0, slugs.indexOf(slug)) % colors.length]

  const load = async (from: string, to: string) => {
    const result = await getCalendar(slugs, from, to).catch(() => "failed" as const)
    if (typeof result !== "string") return result
    setError(bookingsText.errors[result])
    return null
  }
  const openWeek = async (nextView: View, nextDate: string) => {
    const monday = mondayOf(nextDate)
    const result = await load(monday, addDays(monday, 6))
    if (!result) return false
    setError(null)
    setView(nextView)
    setDate(nextDate)
    setWeek(result)
    return true
  }
  const show = (nextView: View, nextDate: string) => {
    // Поле даты можно очистить: тогда остаёмся на прежнем дне.
    if (!nextDate) return
    setFocused(null)
    startTransition(async () => {
      await openWeek(nextView, nextDate)
    })
  }
  // После записи или отмены: день на экране не меняем, обновляем сетку и список.
  const reload = async () => {
    const [, year] = await Promise.all([openWeek(view, date), load(today, addDays(today, adminDaysAhead))])
    if (year) setUpcoming(year.appointments)
  }

  // Открываем неделю, а не день: соседние записи остаются видны.
  const showBooking = (item: AddedBooking) =>
    startTransition(async () => {
      if (!(await openWeek("week", item.date))) return
      setDoctor("")
      setFocused({ ...item })
    })
  // У врача не бывает двух записей на одно время, поэтому этого достаточно.
  const isSame = (booking: AddedBooking | null, item: Appointment) => {
    const start = toClinicTime(item.starts_at)
    return booking?.doctor === item.doctor && booking.date === start.date && booking.time === start.time
  }

  const setStatus = (item: Appointment, status: BookingStatus) => {
    if (status === "cancelled" && !window.confirm(text.cancelConfirm)) return
    startTransition(async () => {
      const result = await updateBooking({ id: item.id, status, note: null }).catch(() => "failed" as const)
      if (typeof result === "string") return setError(bookingsText.errors[result])
      if (status === "cancelled") {
        setSelected(null)
        if (isSame(added, item)) setAdded(null)
      }
      await reload()
    })
  }

  const hoursOf = (slug: string, day: string) => {
    if (isDayOff(week.data.days_off, slug, day)) return text.dayOff
    const row = week.data.hours.find((item) => item.doctor === slug && item.weekday === weekdayOf(day))
    return row ? `${row.opens}–${row.closes}` : text.notWorking
  }

  const dates = view === "day" ? [date] : Array.from({ length: 7 }, (_, index) => addDays(mondayOf(date), index))
  const dayOf = (item: Appointment) => toClinicTime(item.starts_at).date
  const visible = week.appointments.filter(
    (item) => (!doctor || item.doctor === doctor) && dates.includes(dayOf(item))
  )
  const shownDoctors = doctors
    .filter(({ slug, hidden }) => (doctor ? slug === doctor : !hidden || visible.some((item) => item.doctor === slug)))
    .map(({ slug }) => slug)

  const columns: GridColumn[] =
    view === "day"
      ? shownDoctors.map((slug) => ({
          key: slug,
          title: nameOf(slug),
          subtitle: hoursOf(slug, date),
          date,
          isWorking: (from) => isWorking(week.data, slug, date, from),
          items: visible.filter((item) => item.doctor === slug),
        }))
      : dates.map((day) => ({
          key: day,
          title: formatDay(day, "ru"),
          subtitle: doctor ? hoursOf(doctor, day) : "",
          date: day,
          onOpen: () => show("day", day),
          isWorking: (from) => shownDoctors.some((slug) => isWorking(week.data, slug, day, from)),
          items: visible.filter((item) => dayOf(item) === day),
        }))

  const openForm = (day: string, time: string, wanted: string) => {
    const isFree = (slug: string) => freeTimes(week.data, slug, day, cellMinutes, new Date()).includes(time)
    // В неделе врач не выбран: предлагаем первого, кто свободен.
    const free = [wanted, ...(wanted ? [] : shownDoctors)].find((slug) => slug && isFree(slug))
    setSlot({
      doctor: free ?? (wanted || (shownDoctors[0] ?? "")),
      date: day,
      time,
      exact: Boolean(time) && !free,
    })
  }

  const list = upcoming.filter((item) => !doctor || item.doctor === doctor)
  const details = [...week.appointments, ...upcoming].find((item) => item.id === selected)
  const step = view === "day" ? 1 : 7

  return (
    <>
      <div className="flex flex-col gap-4 rounded-2xl bg-card p-4 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="h-11" disabled={pending} onClick={() => show(view, today)}>
            {text.today}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={text.previous}
            disabled={pending}
            onClick={() => show(view, addDays(date, -step))}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={text.next}
            disabled={pending}
            onClick={() => show(view, addDays(date, step))}
          >
            <ChevronRight />
          </Button>
          <p aria-live="polite" className="font-bold max-sm:order-first max-sm:w-full sm:text-lg">
            {view === "day" ? formatDay(date, "ru") : formatWeek(dates[0], dates[6])}
          </p>
          <div role="group" aria-label={text.view} className="flex w-full rounded-full bg-secondary p-1 sm:ml-auto sm:w-auto">
            {(Object.entries(text.views) as [View, string][]).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => {
                  setFocused(null)
                  setView(key)
                }}
                className={cn(
                  "h-10 flex-1 rounded-full px-4 text-sm font-semibold md:h-9 text-secondary-foreground",
                  view === key && "bg-card shadow-soft"
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {doctors.length > 0 ? (
            <Button className="w-full sm:w-auto" onClick={() => openForm(date, "", doctor)}>
              <Plus />
              {text.newTitle}
            </Button>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4">
          <TextField label={text.date} type="date" value={date} onChange={(next) => show(view, next)} />
          <SelectField
            label={text.doctor}
            value={doctor}
            options={{ "": text.allDoctors, ...Object.fromEntries(names) }}
            onChange={setDoctor}
          />
        </div>
        {view === "week" && !doctor ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {shownDoctors.map((slug) => (
              <li key={slug} className="flex items-center gap-2">
                <span aria-hidden className={cn("size-4 rounded-sm border border-l-4", colorOf(slug))} />
                {nameOf(slug)}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-sm text-muted-foreground">{text.hint}</p>
      </div>

      {added ? (
        <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary p-4">
          <p className="min-w-0 break-words">
            <span className="font-bold">
              {text.added}: {added.name}
            </span>
            <br />
            {nameOf(added.doctor)}, {formatDay(added.date, "ru")}, {added.time}
          </p>
          <Button variant="outline" disabled={pending} onClick={() => showBooking(added)}>
            {text.showAdded}
          </Button>
        </div>
      ) : null}

      {error && !details ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {error}
        </p>
      ) : null}

      <CalendarGrid
        columns={columns}
        hours={visibleHours(week.data, shownDoctors, dates, visible.map(spanOf))}
        busy={pending}
        describe={(item) => (view === "week" && !doctor ? nameOf(item.doctor) : serviceOf(item) || text.noServiceShort)}
        colorOf={colorOf}
        isFocused={(item) => isSame(focused, item)}
        focusedRef={focusedRef}
        onCell={(column, time) => openForm(column.date, time, view === "day" ? column.key : doctor)}
        onItem={(item) => {
          setError(null)
          setSelected(item.id)
        }}
      />

      <section aria-label={text.upcoming} className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-soft md:p-6">
        <h2 className="text-lg font-bold">
          {text.upcoming}: {list.length}
        </h2>
        {list.length > 0 ? (
          <ul className="flex flex-col divide-y divide-border">
            {list.slice(0, listSize).map((item) => {
              const start = toClinicTime(item.starts_at)
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <p className="min-w-0 break-words">
                    <span className="font-semibold">
                      {formatDay(start.date, "ru")}, {start.time}
                    </span>{" "}
                    {item.name}
                    <br />
                    <span className="text-sm text-muted-foreground">{nameOf(item.doctor)}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-3">
                    <Badge variant={item.status === "new" ? "warm" : "secondary"}>{statusLabels[item.status]}</Badge>
                    <Button
                      variant="outline"
                      disabled={pending}
                      onClick={() => showBooking({ name: item.name, doctor: item.doctor, ...start })}
                    >
                      {text.showAdded}
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-muted-foreground">{text.upcomingEmpty}</p>
        )}
        {list.length > listSize ? (
          <Button variant="secondary" className="w-fit" onClick={() => setListSize((size) => size + listStep)}>
            {text.more}
          </Button>
        ) : null}
      </section>

      {/* Случайное нажатие мимо окна не должно стирать набранное. */}
      <Dialog open={slot !== null} onOpenChange={(open) => !open && setSlot(null)} disablePointerDismissal>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-2xl [&_fieldset]:shadow-none">
          <div className="flex items-center justify-between gap-3 px-4 pt-4 md:px-6">
            <DialogTitle>{text.newTitle}</DialogTitle>
            <DialogClose render={<Button variant="ghost" />}>{text.close}</DialogClose>
          </div>
          {slot ? (
            <ManualBookingForm
              slot={slot}
              doctors={doctors}
              services={services}
              onSaved={(booking) => {
                setSlot(null)
                setAdded(booking)
                startTransition(reload)
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={details !== undefined} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          {details ? (
            <AppointmentDetails
              item={details}
              doctor={nameOf(details.doctor)}
              service={serviceOf(details)}
              pending={pending}
              error={error}
              onStatus={(status) => setStatus(details, status)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  )
}
