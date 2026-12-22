"use client"

import { useState, useTransition } from "react"

import { type ActionError, updateBooking } from "@/app/actions/admin"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { bookingsText as text, statusLabels } from "@/content/admin"
import type { AdminBooking } from "@/lib/admin-bookings"
import { bookingStatuses, noteMaxLength } from "@/lib/admin-validation"
import { formatPhone } from "@/lib/phone"

const statusOptions = bookingStatuses.map((value) => ({ value, label: statusLabels[value] }))

// Время клиники, а не компьютера, с которого открыта админка.
const dateFormat = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Almaty",
})

export function BookingCard({ booking }: { booking: AdminBooking }) {
  const [saved, setSaved] = useState({ status: booking.status, note: booking.note })
  const [status, setStatus] = useState(booking.status)
  const [note, setNote] = useState(booking.note)
  const [result, setResult] = useState<ActionError | "saved" | null>(null)
  const [pending, startTransition] = useTransition()

  const changed = status !== saved.status || note !== saved.note

  const save = () =>
    startTransition(async () => {
      // Отправляем только изменённое, чтобы не затереть правку другого администратора.
      const response = await updateBooking({
        id: booking.id,
        status: status === saved.status ? null : status,
        note: note === saved.note ? null : note,
      }).catch(() => "failed" as const)
      if (typeof response === "string") return setResult(response)
      const savedNote = response.note ?? note
      setSaved({ status, note: savedNote })
      setNote(savedNote)
      setResult("saved")
    })

  const details = [
    [text.service, booking.service],
    [text.appointment, booking.startsAt && dateFormat.format(new Date(booking.startsAt))],
    [text.doctor, booking.doctor],
    [text.time, booking.preferredTime],
    [text.language, text.languages[booking.locale] ?? booking.locale],
  ].filter(([, value]) => value)

  return (
    <article aria-label={booking.name} className="grid gap-4 rounded-2xl bg-card p-4 shadow-soft md:grid-cols-2 md:p-6">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={saved.status === "new" ? "warm" : "secondary"}>{statusLabels[saved.status]}</Badge>
          <time dateTime={booking.createdAt} className="text-sm text-muted-foreground">
            {dateFormat.format(new Date(booking.createdAt))}
          </time>
        </div>
        <h2 className="text-lg font-bold break-words">{booking.name}</h2>
        <a href={`tel:${booking.phone}`} className="w-fit py-1 font-semibold text-primary underline underline-offset-4">
          {formatPhone(booking.phone.slice(2))}
        </a>
        {details.map(([label, value]) => (
          <p key={label} className="text-sm">
            <span className="text-muted-foreground">{label}:</span> {value}
          </p>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        <Label htmlFor={`status-${booking.id}`}>{text.status}</Label>
        <Select
          items={statusOptions}
          value={status}
          disabled={pending}
          onValueChange={(value) => {
            if (value) setStatus(value)
            setResult(null)
          }}
        >
          <SelectTrigger id={`status-${booking.id}`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            {statusOptions.map(({ value, label }) => (
              <SelectItem key={value} value={value} className="min-h-11">
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Label htmlFor={`note-${booking.id}`}>{text.note}</Label>
        <textarea
          id={`note-${booking.id}`}
          rows={2}
          maxLength={noteMaxLength}
          disabled={pending}
          value={note}
          onChange={(event) => {
            setNote(event.target.value)
            setResult(null)
          }}
          className="w-full rounded-md border border-input bg-background px-4 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={save} disabled={pending || !changed}>
            {text.save}
          </Button>
          {result === "saved" ? <p role="status">{text.saved}</p> : null}
          {result && result !== "saved" ? (
            <p role="alert" className="text-sm text-destructive">
              {text.errors[result]}
            </p>
          ) : null}
        </div>
      </div>
    </article>
  )
}
