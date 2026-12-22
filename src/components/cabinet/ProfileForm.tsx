"use client"

import { useId, useState } from "react"
import { useTranslations } from "next-intl"

import { saveProfile } from "@/app/actions/cabinet"
import { PhoneInput } from "@/components/booking/PhoneInput"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { formatPhone } from "@/lib/phone"
import type { Profile } from "@/lib/patient-bookings"
import { contactSchema } from "@/lib/validation"

import { type ClinicPhone, useCabinetAction } from "./useCabinetAction"

export function ProfileForm({ profile, phone: clinicPhone }: { profile: Profile | null; phone: ClinicPhone }) {
  const t = useTranslations("cabinet.profile")
  const bookingText = useTranslations("booking")
  const id = useId()
  const [name, setName] = useState(profile?.name ?? "")
  const [phone, setPhone] = useState(profile ? formatPhone(profile.phone.slice(2)) : "")
  const [errors, setErrors] = useState<{ name?: string[]; phone?: string[] }>({})
  const { run, pending, result, error, reset } = useCabinetAction(clinicPhone)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = contactSchema.safeParse({ name, phone })
    const issues = parsed.success ? [] : parsed.error.issues
    const messagesOf = (field: string) => {
      const found = issues.filter(({ path }) => path[0] === field).map(({ message }) => message)
      return found.length > 0 ? found : undefined
    }
    setErrors({ name: messagesOf("name"), phone: messagesOf("phone") })
    if (parsed.success) run(() => saveProfile({ name, phone }))
  }

  const errorText = (field: "name" | "phone") =>
    errors[field] ? (
      <p id={`${id}-${field}-error`} className="text-sm text-destructive">
        {bookingText(`errors.${errors[field][0]}`)}
      </p>
    ) : null
  const errorProps = (field: "name" | "phone") => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  })

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-4 rounded-2xl bg-card p-4 shadow-soft md:p-6"
    >
      <h2 id={`${id}-title`} className="text-xl font-bold">
        {t("title")}
      </h2>
      <p className="text-sm text-muted-foreground">{t("text")}</p>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>{bookingText("name")}</Label>
        <Input
          id={`${id}-name`}
          autoComplete="name"
          aria-required="true"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            reset()
          }}
          {...errorProps("name")}
        />
        {errorText("name")}
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-phone`}>{bookingText("phone")}</Label>
        <PhoneInput
          id={`${id}-phone`}
          value={phone}
          onChange={(value) => {
            setPhone(value)
            reset()
          }}
          {...errorProps("phone")}
        />
        {errorText("phone")}
      </div>
      {error}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {t("save")}
        </Button>
        {result === "saved" ? <p role="status">{t("saved")}</p> : null}
      </div>
    </form>
  )
}
