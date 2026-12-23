"use client"

import { useEffect, useId, useRef, useState } from "react"
import { useLocale, useTranslations } from "next-intl"

import { getFreeDays } from "@/app/actions/booking"
import { Button } from "@/components/ui/button"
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
  // Стрелки сразу выбирают соседнее время, поэтому при выборе с клавиатуры список не сворачиваем.
  const byKeyboard = useRef(false)
  const [keepOpen, setKeepOpen] = useState(false)
  const timesRef = useRef<HTMLFieldSetElement>(null)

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
  const chosen = times.filter((time) => value === `${date}T${time}`)
  const collapsed = chosen.length > 0 && !keepOpen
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
        <fieldset
          ref={timesRef}
          tabIndex={-1}
          aria-describedby={errorId}
          className="outline-none"
          onKeyDown={() => {
            byKeyboard.current = true
          }}
          onPointerDown={() => {
            byKeyboard.current = false
          }}
        >
          <legend className="mb-2 text-base leading-none font-medium">{t("slot")}</legend>
          <div className="grid grid-cols-4 gap-2">
            {(collapsed ? chosen : times).map((time) => (
              <label
                key={time}
                className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-input bg-background text-base font-medium hover:border-primary has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name={`${id}-time`}
                  value={time}
                  checked={value === `${date}T${time}`}
                  onChange={() => {
                    setKeepOpen(byKeyboard.current)
                    onChange(`${date}T${time}`)
                  }}
                  className="sr-only"
                />
                {time}
              </label>
            ))}
            {collapsed ? (
              <Button
                variant="outline"
                className="col-span-3 h-auto min-h-11"
                onClick={() => {
                  onChange("")
                  timesRef.current?.focus()
                }}
              >
                {t("slotChange")}
              </Button>
            ) : null}
          </div>
        </fieldset>
      ) : null}
    </>
  )
}
