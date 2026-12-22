"use client"

import { useEffect, useId, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleCheck, LoaderCircle } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Controller, useForm } from "react-hook-form"

import { submitBooking } from "@/app/actions/booking"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { bookingTimes } from "@/content/booking"
import { clinic, privacyHref } from "@/content/clinic"
import type { ServiceOption } from "@/content/services"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import { formatPhone, maskPhone } from "@/lib/phone"
import { type BookingData, type BookingInput, bookingSchema } from "@/lib/validation"

type BookingFormProps = {
  services: ServiceOption[]
  defaultService?: string
}

const emptyPhone = formatPhone("")

const phoneLink = () => (
  <a href={clinic.phone.href} className="font-semibold whitespace-nowrap underline underline-offset-4">
    {clinic.phone.display}
  </a>
)

export function BookingForm({ services, defaultService = "" }: BookingFormProps) {
  const t = useTranslations("booking")
  const locale = useLocale() as Locale
  const id = useId()
  const [result, setResult] = useState<"success" | "failed" | null>(null)
  const successRef = useRef<HTMLDivElement>(null)

  const {
    register,
    control,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingInput, unknown, BookingData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { name: "", phone: "", service: defaultService, time: "", consent: false, website: "" },
  })

  // После отправки форма исчезает: переводим фокус на "Спасибо", чтобы его прочитал скринридер.
  useEffect(() => {
    if (result === "success") successRef.current?.focus()
  }, [result])

  const onSubmit = handleSubmit(async () => {
    setResult(null)
    try {
      // Отправляем значения как введены: сервер проверяет их сам той же схемой.
      const saved = await submitBooking(getValues(), locale)
      setResult(saved ? "success" : "failed")
    } catch {
      // Нет сети или сервер не ответил.
      setResult("failed")
    }
  })

  if (result === "success") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="flex flex-col items-start gap-3 py-4 outline-none">
        <CircleCheck className="size-12 text-brand" aria-hidden="true" />
        <p className="text-2xl font-bold">{t("successTitle")}</p>
        <p>{t.rich("successText", { phone: phoneLink })}</p>
      </div>
    )
  }

  const timeOptions = bookingTimes.map((time) => ({ value: time.value, label: time.label[locale] }))
  const errorText = (field: "name" | "phone" | "consent") => {
    const key = errors[field]?.message
    if (!key) return null
    return (
      <p id={`${id}-${field}-error`} className="text-sm text-destructive">
        {t(`errors.${key}`)}
      </p>
    )
  }
  const errorProps = (field: "name" | "phone" | "consent") => ({
    "aria-invalid": Boolean(errors[field]),
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`}>{t("name")}</Label>
        <Input
          id={`${id}-name`}
          autoComplete="name"
          placeholder={t("namePlaceholder")}
          aria-required="true"
          {...errorProps("name")}
          {...register("name")}
        />
        {errorText("name")}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-phone`}>{t("phone")}</Label>
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <Input
              id={`${id}-phone`}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+7 (700) 000-00-00"
              aria-required="true"
              {...errorProps("phone")}
              {...field}
              onFocus={() => {
                if (!field.value) field.onChange(emptyPhone)
              }}
              onBlur={() => {
                if (field.value === emptyPhone) field.onChange("")
                field.onBlur()
              }}
              onChange={(event) => {
                const input = event.target
                const next = maskPhone(input.value, input.selectionStart ?? input.value.length, field.value)
                field.onChange(next.value)
                // React ставит курсор в конец, если значение изменилось: возвращаем его на место.
                requestAnimationFrame(() => {
                  if (document.activeElement === input) input.setSelectionRange(next.caret, next.caret)
                })
              }}
            />
          )}
        />
        {errorText("phone")}
      </div>

      {(
        [
          { name: "service", options: services },
          { name: "time", options: timeOptions },
        ] as const
      ).map(({ name, options }) => (
        <div key={name} className="flex flex-col gap-2">
          <Label htmlFor={`${id}-${name}`}>{t(name)}</Label>
          <Controller
            control={control}
            name={name}
            render={({ field }) => (
              <Select
                items={options}
                value={field.value || null}
                onValueChange={(value) => field.onChange(value ?? "")}
              >
                <SelectTrigger id={`${id}-${name}`} ref={field.ref} onBlur={field.onBlur} className="w-full">
                  <SelectValue placeholder={t(`${name}Placeholder`)} />
                </SelectTrigger>
                <SelectContent alignItemWithTrigger={false}>
                  {options.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="min-h-11">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      ))}

      {/* Ловушка для ботов: убрана с экрана, с клавиатуры и из скринридера. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={`${id}-website`}>{t("honeypot")}</label>
        <input id={`${id}-website`} type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex items-start gap-1">
          <span className="-ml-3 flex size-11 shrink-0 items-center justify-center">
            <input
              id={`${id}-consent`}
              type="checkbox"
              aria-required="true"
              className="size-5 cursor-pointer rounded-sm accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              {...errorProps("consent")}
              {...register("consent")}
            />
          </span>
          <label htmlFor={`${id}-consent`} className="cursor-pointer py-2.5 text-sm leading-relaxed">
            {t.rich("consent", {
              link: (chunks) => (
                <Link href={privacyHref} target="_blank" className="text-primary underline underline-offset-4">
                  {chunks}
                </Link>
              ),
            })}
          </label>
        </div>
        {errorText("consent")}
      </div>

      {result === "failed" ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {t.rich("failed", { phone: phoneLink })}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
        {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  )
}
