"use client"

import { useState, useTransition } from "react"

import { addDayOff, deleteDayOff, saveDoctorHours } from "@/app/actions/calendar"
import { Button } from "@/components/ui/button"
import { contentText, scheduleText as text, weekdayLabels } from "@/content/admin"
import type { DayOff, DoctorHours } from "@/lib/calendar"
import { weekdays } from "@/lib/content-schema"
import { formatDate } from "@/lib/format"

import { CheckField, EditForm, SelectField, TextField } from "./fields"

type Doctor = { slug: string; name: string }
type Day = { works: boolean; opens: string; closes: string; breakStarts: string; breakEnds: string }

const newDay: Day = { works: false, opens: "09:00", closes: "18:00", breakStarts: "13:00", breakEnds: "14:00" }

const toDays = (hours: DoctorHours[]): Day[] =>
  weekdays.map((_, index) => {
    const row = hours.find(({ weekday }) => weekday === index + 1)
    if (!row) return newDay
    return {
      works: true,
      opens: row.opens,
      closes: row.closes,
      breakStarts: row.break_starts ?? "",
      breakEnds: row.break_ends ?? "",
    }
  })

function HoursForm({ doctor, hours }: { doctor: string; hours: DoctorHours[] }) {
  const [days, setDays] = useState(() => toDays(hours))
  const set = (index: number, part: Partial<Day>) =>
    setDays((current) => current.map((day, i) => (i === index ? { ...day, ...part } : day)))

  const save = () =>
    saveDoctorHours(
      doctor,
      days.flatMap((day, index) =>
        day.works
          ? [
              {
                weekday: index + 1,
                opens: day.opens,
                closes: day.closes,
                break_starts: day.breakStarts || null,
                break_ends: day.breakEnds || null,
              },
            ]
          : []
      )
    )

  return (
    <EditForm save={save} label={text.hours} messages={text.results}>
      <h2 className="text-xl font-bold">{text.hours}</h2>
      <p className="text-sm text-muted-foreground">{text.hoursHint}</p>
      {weekdays.map((name, index) => {
        const day = days[index]
        return (
          <div key={name} role="group" aria-label={weekdayLabels[name]} className="grid gap-3 lg:grid-cols-5 lg:items-end">
            <CheckField label={weekdayLabels[name]} checked={day.works} onChange={(works) => set(index, { works })} />
            {day.works ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-4">
                <TextField label={text.opens} type="time" value={day.opens} onChange={(opens) => set(index, { opens })} />
                <TextField
                  label={text.closes}
                  type="time"
                  value={day.closes}
                  onChange={(closes) => set(index, { closes })}
                />
                <TextField
                  label={text.breakStarts}
                  type="time"
                  required={day.breakEnds !== ""}
                  value={day.breakStarts}
                  onChange={(breakStarts) => set(index, { breakStarts })}
                />
                <TextField
                  label={text.breakEnds}
                  type="time"
                  required={day.breakStarts !== ""}
                  value={day.breakEnds}
                  onChange={(breakEnds) => set(index, { breakEnds })}
                />
              </div>
            ) : null}
          </div>
        )
      })}
    </EditForm>
  )
}

function DaysOff({ doctors, daysOff }: { doctors: Doctor[]; daysOff: DayOff[] }) {
  const [doctor, setDoctor] = useState("")
  const [starts, setStarts] = useState("")
  const [ends, setEnds] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const names = new Map(doctors.map(({ slug, name }) => [slug, name]))

  const remove = (id: string) =>
    startTransition(async () => {
      const result = await deleteDayOff(id).catch(() => "failed" as const)
      setError(result === "saved" ? null : text.results[result])
    })

  return (
    <>
      <EditForm
        save={() => addDayOff({ doctor: doctor || null, starts, ends: ends || starts })}
        label={text.daysOff}
        messages={text.results}
        onSaved={() => {
          setStarts("")
          setEnds("")
        }}
      >
        <h2 className="text-xl font-bold">{text.daysOff}</h2>
        <p className="text-sm text-muted-foreground">{text.daysOffHint}</p>
        <div className="grid gap-4 md:grid-cols-3">
          <SelectField
            label={text.who}
            value={doctor}
            options={{ "": text.wholeClinic, ...Object.fromEntries(names) }}
            onChange={setDoctor}
          />
          <TextField label={text.starts} type="date" value={starts} onChange={setStarts} />
          <TextField label={text.ends} type="date" required={false} min={starts} value={ends} onChange={setEnds} />
        </div>
      </EditForm>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {daysOff.length > 0 ? (
        <ul aria-label={text.daysOffList} className="flex flex-col gap-2">
          {daysOff.map((off) => (
            <li
              key={off.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-card p-4 shadow-soft"
            >
              <span>
                <span className="font-semibold">
                  {off.doctor ? (names.get(off.doctor) ?? off.doctor) : text.wholeClinic}
                </span>
                : {formatDate(off.starts, "ru")}
                {off.ends !== off.starts ? ` – ${formatDate(off.ends, "ru")}` : ""}
              </span>
              <Button variant="destructive" disabled={pending} onClick={() => remove(off.id)}>
                {contentText.remove}
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p>{text.noDaysOff}</p>
      )}
    </>
  )
}

type ScheduleEditorProps = { doctors: Doctor[]; hours: DoctorHours[]; daysOff: DayOff[] }

export function ScheduleEditor({ doctors, hours, daysOff }: ScheduleEditorProps) {
  const [doctor, setDoctor] = useState(doctors[0]?.slug ?? "")
  if (!doctor) return <p>{text.noDoctors}</p>

  return (
    <>
      <SelectField
        label={text.doctor}
        value={doctor}
        options={Object.fromEntries(doctors.map(({ slug, name }) => [slug, name]))}
        onChange={setDoctor}
      />
      {/* Ключ: у другого врача форма начинается с его часов. */}
      <HoursForm key={doctor} doctor={doctor} hours={hours.filter((row) => row.doctor === doctor)} />
      <DaysOff doctors={doctors} daysOff={daysOff} />
    </>
  )
}
