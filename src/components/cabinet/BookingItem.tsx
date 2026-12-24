"use client"

import { useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { cancelBooking, hideBooking, moveBooking } from "@/app/actions/cabinet"
import { SlotPicker } from "@/components/booking/SlotPicker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import type { Locale } from "@/i18n/routing"
import { toClinicTime } from "@/lib/calendar"
import { formatDate, formatDay } from "@/lib/format"
import type { PatientBooking } from "@/lib/patient-bookings"

import { type ClinicPhone, PhoneLink, useCabinetAction } from "./useCabinetAction"

type BookingItemProps = {
  booking: PatientBooking
  phone: ClinicPhone
  upcoming: boolean
  // Не поздно ли отменить или перенести. Окончательно это проверяет база.
  changeable: boolean
}

export function BookingItem({ booking, phone, upcoming, changeable }: BookingItemProps) {
  const t = useTranslations("cabinet")
  const locale = useLocale() as Locale
  const [panel, setPanel] = useState<"cancel" | "move" | "hide" | null>(null)
  const [slot, setSlot] = useState("")
  // Меняется, когда свободное время нужно загрузить заново.
  const [attempt, setAttempt] = useState(0)
  const { run, pending, error, reset } = useCabinetAction(phone)

  const { id, service, doctor, status } = booking
  const title = booking.service_title?.[locale] ?? t("noService")
  const start = booking.starts_at ? toClinicTime(booking.starts_at) : null
  const when = start
    ? `${upcoming ? formatDay(start.date, locale) : formatDate(start.date, locale)}, ${start.time}`
    : t("callback")
  // У прошедшей записи «Ждёт подтверждения» только сбивало бы с толку.
  const showStatus = upcoming || status === "done" || status === "cancelled"

  const open = (next: typeof panel) => {
    reset()
    setSlot("")
    setPanel(next)
  }
  const move = () =>
    run(
      () => moveBooking(id, slot),
      (result) => {
        if (result === "saved") setPanel(null)
        if (result !== "busy") return
        setSlot("")
        setAttempt((value) => value + 1)
      }
    )

  return (
    <article aria-label={`${title}, ${when}`} className="flex flex-col gap-4 rounded-2xl bg-card p-4 shadow-soft md:p-6">
      <div className="flex flex-col gap-2">
        {showStatus ? (
          <Badge variant={status === "new" ? "warm" : "secondary"}>{t(`statuses.${status}`)}</Badge>
        ) : null}
        <h3 className="text-lg font-bold break-words">{title}</h3>
        <p className="font-semibold">{when}</p>
        {booking.doctor_name ? <p className="text-muted-foreground">{booking.doctor_name[locale]}</p> : null}
      </div>

      {upcoming && !changeable ? (
        <p className="text-sm">{t.rich("late", { phone: () => <PhoneLink phone={phone} /> })}</p>
      ) : null}

      {upcoming && changeable && panel === null ? (
        <div className="flex flex-wrap gap-3">
          {start && service && doctor ? <Button onClick={() => open("move")}>{t("move")}</Button> : null}
          <Button variant="outline" onClick={() => open("cancel")}>
            {t("cancel")}
          </Button>
        </div>
      ) : null}

      {!upcoming && panel === null ? (
        <Button variant="outline" className="self-start" onClick={() => open("hide")}>
          {t("hide")}
        </Button>
      ) : null}

      {panel === "hide" ? (
        <div className="flex flex-col gap-3">
          <p>{t("hideAsk")}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="destructive" disabled={pending} onClick={() => run(() => hideBooking(id))}>
              {t("hideYes")}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => open(null)}>
              {t("hideNo")}
            </Button>
          </div>
        </div>
      ) : null}

      {panel === "cancel" ? (
        <div className="flex flex-col gap-3">
          <p>{t("cancelAsk")}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="destructive" disabled={pending} onClick={() => run(() => cancelBooking(id))}>
              {t("cancelYes")}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => open(null)}>
              {t("back")}
            </Button>
          </div>
        </div>
      ) : null}

      {panel === "move" && service && doctor ? (
        <section aria-label={t("moveTitle")} className="flex max-w-md flex-col gap-4">
          <SlotPicker
            key={attempt}
            service={service}
            doctor={doctor}
            value={slot}
            onChange={setSlot}
            invalid={false}
            hints={{ failed: t("slotsFailed"), empty: t("slotsEmpty") }}
          />
          <p className="text-sm text-muted-foreground">{t("moveHint")}</p>
          <div className="flex flex-wrap gap-3">
            <Button disabled={pending || !slot} onClick={move}>
              {t("moveSave")}
            </Button>
            <Button variant="outline" disabled={pending} onClick={() => open(null)}>
              {t("back")}
            </Button>
          </div>
        </section>
      ) : null}

      {error}
    </article>
  )
}
