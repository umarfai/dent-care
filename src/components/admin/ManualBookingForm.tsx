"use client"

import { useState } from "react"

import { createAppointment } from "@/app/actions/calendar"
import { Label } from "@/components/ui/label"
import { calendarText as text } from "@/content/admin"

import { EditForm, SelectField, TextField } from "./fields"

export type CalendarService = { slug: string; title: string; minutes: number }

type ManualBookingFormProps = {
  date: string
  doctors: { slug: string; name: string }[]
  services: CalendarService[]
  onSaved: (date: string) => void
}

export function ManualBookingForm({ date, doctors, services, onSaved }: ManualBookingFormProps) {
  const empty = { name: "", phone: "", service: "", doctor: doctors[0]?.slug ?? "", date, time: "", minutes: "30", note: "" }
  const [fields, setFields] = useState(empty)
  const set = (part: Partial<typeof empty>) => setFields((current) => ({ ...current, ...part }))

  return (
    <EditForm
      label={text.newTitle}
      messages={text.results}
      save={() => createAppointment({ ...fields, minutes: Number(fields.minutes) })}
      onSaved={() => {
        onSaved(fields.date)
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
          label={text.doctor}
          value={fields.doctor}
          options={Object.fromEntries(doctors.map(({ slug, name }) => [slug, name]))}
          onChange={(doctor) => set({ doctor })}
        />
        <SelectField
          label={text.service}
          value={fields.service}
          options={{ "": text.noService, ...Object.fromEntries(services.map(({ slug, title }) => [slug, title])) }}
          onChange={(service) => {
            const minutes = services.find(({ slug }) => slug === service)?.minutes
            set({ service, ...(minutes ? { minutes: String(minutes) } : {}) })
          }}
        />
        <TextField label={text.date} type="date" value={fields.date} onChange={(value) => set({ date: value })} />
        <TextField label={text.time} type="time" value={fields.time} onChange={(time) => set({ time })} />
        <TextField
          label={text.minutes}
          type="number"
          min={5}
          max={480}
          value={fields.minutes}
          onChange={(minutes) => set({ minutes })}
        />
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
