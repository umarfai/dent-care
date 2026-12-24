"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import type { PatientBooking } from "@/lib/patient-bookings"

import { BookingItem } from "./BookingItem"
import type { ClinicPhone } from "./useCabinetAction"

// Сколько карточек видно, пока не нажали «Ещё».
const visibleCount = 3

export function PastBookings({ bookings, phone }: { bookings: PatientBooking[]; phone: ClinicPhone }) {
  const t = useTranslations("cabinet")
  const [expanded, setExpanded] = useState(false)
  const hidden = bookings.length - visibleCount

  return (
    <section aria-labelledby="past" className="flex flex-col gap-4">
      <h2 id="past" className="text-2xl font-bold tracking-tight">
        {t("past")}
      </h2>
      {(expanded ? bookings : bookings.slice(0, visibleCount)).map((booking) => (
        <BookingItem key={booking.id} booking={booking} phone={phone} upcoming={false} changeable={false} />
      ))}
      {hidden > 0 ? (
        <Button variant="outline" aria-expanded={expanded} className="self-start" onClick={() => setExpanded(!expanded)}>
          {expanded ? t("less") : t("more", { count: hidden })}
        </Button>
      ) : null}
    </section>
  )
}
