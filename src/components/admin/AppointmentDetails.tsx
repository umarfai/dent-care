"use client"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DialogClose, DialogTitle } from "@/components/ui/dialog"
import { calendarText as text, statusLabels } from "@/content/admin"
import type { Appointment } from "@/lib/admin-calendar"
import type { BookingStatus } from "@/lib/admin-validation"
import { toClinicTime } from "@/lib/calendar"
import { formatDay } from "@/lib/format"
import { formatPhone } from "@/lib/phone"

type AppointmentDetailsProps = {
  item: Appointment
  doctor: string
  service: string
  pending: boolean
  error: string | null
  onStatus: (status: BookingStatus) => void
}

// Содержимое окна, которое открывается нажатием на запись в сетке.
export function AppointmentDetails({ item, doctor, service, pending, error, onStatus }: AppointmentDetailsProps) {
  const start = toClinicTime(item.starts_at)
  const created = toClinicTime(item.created_at)
  return (
    <>
      <div className="flex flex-col items-start gap-2">
        <Badge variant={item.status === "new" ? "warm" : "secondary"}>{statusLabels[item.status]}</Badge>
        <DialogTitle className="break-words">{item.name}</DialogTitle>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="font-bold">
          {formatDay(start.date, "ru")}, {start.time}–{toClinicTime(item.ends_at).time}
        </p>
        <p>{doctor}</p>
        {service ? <p>{service}</p> : null}
        <a href={`tel:${item.phone}`} className="w-fit py-1 text-primary underline underline-offset-4">
          {formatPhone(item.phone.slice(2))}
        </a>
        {item.gender ? (
          <p>
            {text.gender}: {text.genders[item.gender].toLowerCase()}
          </p>
        ) : null}
        {item.note ? <p className="break-words whitespace-pre-line">{item.note}</p> : null}
        <p className="text-sm text-muted-foreground">
          {text.createdAt}: {formatDay(created.date, "ru")}, {created.time}
        </p>
      </div>
      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {item.status === "new" ? (
          <Button disabled={pending} onClick={() => onStatus("confirmed")}>
            {text.confirm}
          </Button>
        ) : null}
        {item.status !== "done" ? (
          <Button variant="destructive" disabled={pending} onClick={() => onStatus("cancelled")}>
            {text.cancel}
          </Button>
        ) : null}
        <DialogClose render={<Button variant="outline" />}>{text.close}</DialogClose>
      </div>
    </>
  )
}
