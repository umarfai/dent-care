"use client"

import { useEffect, useState } from "react"

import { createAppointment, getCalendar } from "@/app/actions/calendar"
import { Label } from "@/components/ui/label"
import { calendarText as text } from "@/content/admin"
import { type CalendarData, freeTimes } from "@/lib/calendar"

import { EditForm, SelectField, TextField } from "./fields"

export type CalendarService = { slug: string; title: string; minutes: number }

export type AddedBooking = { name: string; doctor: string; date: string; time: string }

type ManualBookingFormProps = {
  date: string
  doctors: { slug: string; name: string }[]
  services: CalendarService[]
  // Меняется, когда календарь загружен заново: значит, свободное время могло измениться.
  refreshKey: unknown
  onSaved: (added: AddedBooking) => void
}

// Вариант списка, после которого время вводят вручную, например вне рабочих часов.
const other = "other"
type Loaded = { doctor: string; date: string; data: CalendarData | null; now: Date }

export function ManualBookingForm({ date, doctors, services, refreshKey, onSaved }: ManualBookingFormProps) {
  const empty = {
    name: "",
    phone: "",
    gender: "" as "" | "m" | "f",
    service: "",
    doctor: doctors[0]?.slug ?? "",
    date,
    time: "",
    exact: false,
    minutes: "30",
    note: "",
  }
  const [fields, setFields] = useState(empty)
  const set = (part: Partial<typeof empty>) => setFields((current) => ({ ...current, ...part }))
  // Врач, день или длительность изменились: выбранное из списка время могло стать занятым.
  const setSlot = (part: Partial<typeof empty>) =>
    setFields((current) => ({ ...current, ...part, time: current.exact ? current.time : "" }))

  const { doctor, date: day } = fields
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  useEffect(() => {
    if (!doctor || !day) return
    let active = true
    getCalendar([doctor], day, day)
      .catch(() => "failed" as const)
      .then((result) => {
        if (active) setLoaded({ doctor, date: day, data: typeof result === "string" ? null : result.data, now: new Date() })
      })
    return () => {
      active = false
    }
  }, [doctor, day, refreshKey])

  const current = loaded?.doctor === doctor && loaded.date === day ? loaded : null
  const minutes = Number(fields.minutes)
  const times = current?.data && minutes >= 5 ? freeTimes(current.data, doctor, day, minutes, current.now) : []
  const timeHint = () => {
    if (!current) return text.loadingTimes
    if (!current.data) return text.timesFailed
    return times.length > 0 ? text.chooseTime : text.noTimes
  }

  return (
    <EditForm
      label={text.newTitle}
      messages={text.results}
      save={() => createAppointment({ ...fields, minutes })}
      onSaved={() => {
        onSaved({ name: fields.name.trim(), doctor, date: day, time: fields.time })
        setFields({ ...empty, doctor: fields.doctor, date: fields.date })
      }}
    >
      <p className="text-sm text-muted-foreground">{text.consentHint}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label={text.name} maxLength={100} value={fields.name} onChange={(name) => set({ name })} />
        <TextField
          label={text.phone}
          type="tel"
          maxLength={30}
          placeholder="+7 700 000 00 00"
          value={fields.phone}
          onChange={(phone) => set({ phone })}
        />
        <SelectField
          label={text.gender}
          value={fields.gender}
          options={text.genders}
          onChange={(gender) => set({ gender })}
        />
        <SelectField
          label={text.doctor}
          value={fields.doctor}
          options={Object.fromEntries(doctors.map(({ slug, name }) => [slug, name]))}
          onChange={(next) => setSlot({ doctor: next })}
        />
        <SelectField
          label={text.service}
          value={fields.service}
          options={{ "": text.noService, ...Object.fromEntries(services.map(({ slug, title }) => [slug, title])) }}
          onChange={(service) => {
            const length = services.find(({ slug }) => slug === service)?.minutes
            if (length) setSlot({ service, minutes: String(length) })
            else set({ service })
          }}
        />
        <TextField label={text.date} type="date" value={fields.date} onChange={(value) => setSlot({ date: value })} />
        <TextField
          label={text.minutes}
          type="number"
          min={5}
          max={480}
          value={fields.minutes}
          onChange={(value) => setSlot({ minutes: value })}
        />
        <SelectField
          label={text.time}
          required
          value={fields.exact ? other : fields.time}
          options={{ "": timeHint(), ...Object.fromEntries(times.map((time) => [time, time])), [other]: text.otherTime }}
          onChange={(value) => set(value === other ? { exact: true, time: "" } : { exact: false, time: value })}
        />
        {fields.exact ? (
          <TextField label={text.exactTime} type="time" value={fields.time} onChange={(time) => set({ time })} />
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="manual-note">{text.note}</Label>
        <textarea
          id="manual-note"
          rows={2}
          maxLength={1000}
          value={fields.note}
          onChange={(event) => set({ note: event.target.value })}
          className="w-full rounded-md border border-input bg-background px-4 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        />
      </div>
    </EditForm>
  )
}
