"use client"

import { useEffect, useId, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { getFreeDays } from "@/app/actions/booking"
import { Label } from "@/components/ui/label"
import type { Locale } from "@/i18n/routing"
import type { FreeDay } from "@/lib/calendar"
import { formatDay } from "@/lib/format"

import { FormSelect } from "./FormSelect"

type SlotPickerProps = {
  service: string
  doctor: string
  // "2026-12-25T10:00" или пусто
  value: string
  onChange: (value: string) => void
  invalid: boolean
  errorId?: string
  // Свои подсказки, если рядом нет кнопки «Перезвоните мне».
  hints?: { failed: string; empty: string }
}

// Свободные дни и время. При смене услуги или врача форма создаёт его заново (key), поэтому загрузка одна.
export function SlotPicker({ service, doctor, value, onChange, invalid, errorId, hints }: SlotPickerProps) {
  const t = useTranslations("booking")
  const locale = useLocale() as Locale
  const id = useId()
  const [days, setDays] = useState<FreeDay[] | "failed" | null>(null)
  const [date, setDate] = useState("")

  useEffect(() => {
    let active = true
    getFreeDays(service, doctor)
      .catch(() => "failed" as const)
      .then((result) => {
        if (active) setDays(result)
      })
    return () => {
      active = false
    }
  }, [service, doctor])

  if (days === null) return <p role="note">{t("slotsLoading")}</p>
  if (days === "failed" || days.length === 0) {
    return (
      <p role="note" className="rounded-md bg-muted p-4 text-sm">
        {days === "failed" ? (hints?.failed ?? t("slotsFailed")) : (hints?.empty ?? t("slotsEmpty"))}
      </p>
    )
  }

  const times = days.find((day) => day.date === date)?.times ?? []
  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-day`}>{t("day")}</Label>
        <FormSelect
          id={`${id}-day`}
          options={days.map((day) => ({ value: day.date, label: formatDay(day.date, locale) }))}
          value={date}
          placeholder={t("dayPlaceholder")}
          invalid={invalid && !date}
          errorId={errorId}
          onChange={(next) => {
            setDate(next)
            onChange("")
          }}
        />
      </div>
      {times.length > 0 ? (
        <fieldset aria-describedby={errorId}>
          <legend className="mb-2 text-base leading-none font-medium">{t("slot")}</legend>
          <div className="grid grid-cols-4 gap-2">
            {times.map((time) => (
              <label
                key={time}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-input bg-background text-base font-medium hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name={`${id}-time`}
                  value={time}
                  checked={value === `${date}T${time}`}
                  onChange={() => onChange(`${date}T${time}`)}
                  className="sr-only"
                />
                {time}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}
    </>
  )
}
