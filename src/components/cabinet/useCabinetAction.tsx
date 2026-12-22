"use client"

import { type ReactNode, useState, useTransition } from "react"
import { useTranslations } from "next-intl"

import type { CabinetResult } from "@/app/actions/cabinet"
import type { Clinic } from "@/lib/content"

export type ClinicPhone = Clinic["phone"]

export const PhoneLink = ({ phone }: { phone: ClinicPhone }) => (
  <a href={phone.href} className="font-semibold whitespace-nowrap underline underline-offset-4">
    {phone.display}
  </a>
)

// Запускает действие кабинета и готовит текст ошибки. Успех видно по обновлённой странице.
export const useCabinetAction = (phone: ClinicPhone) => {
  const t = useTranslations("cabinet.errors")
  const [result, setResult] = useState<CabinetResult | null>(null)
  const [pending, startTransition] = useTransition()

  const run = (action: () => Promise<CabinetResult>, onResult?: (result: CabinetResult) => void) =>
    startTransition(async () => {
      setResult(null)
      const next = await action().catch(() => "failed" as const)
      setResult(next)
      onResult?.(next)
    })

  const error: ReactNode =
    result && result !== "saved" ? (
      <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
        {t.rich(result, { phone: () => <PhoneLink phone={phone} /> })}
      </p>
    ) : null

  return { run, pending, result, error, reset: () => setResult(null) }
}
