"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"

import { deleteAccount } from "@/app/actions/cabinet"
import { Button } from "@/components/ui/button"

import { type ClinicPhone, useCabinetAction } from "./useCabinetAction"

export function DeleteAccount({ phone }: { phone: ClinicPhone }) {
  const t = useTranslations("cabinet")
  const [asking, setAsking] = useState(false)
  const { run, pending, error } = useCabinetAction(phone)

  return (
    <section aria-label={t("remove.title")} className="flex flex-col items-start gap-4 rounded-2xl border border-border p-4 md:p-6">
      <h2 className="text-xl font-bold">{t("remove.title")}</h2>
      <p className="text-sm">{t("remove.text")}</p>
      {asking ? (
        <div className="flex flex-wrap gap-3">
          <Button variant="destructive" disabled={pending} onClick={() => run(deleteAccount)}>
            {t("remove.confirm")}
          </Button>
          <Button variant="outline" disabled={pending} onClick={() => setAsking(false)}>
            {t("back")}
          </Button>
        </div>
      ) : (
        <Button variant="outline" onClick={() => setAsking(true)}>
          {t("remove.start")}
        </Button>
      )}
      {error}
    </section>
  )
}
