"use client"

import { useEffect, useId, useRef, useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CircleCheck, LoaderCircle } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { Controller, useForm, useWatch } from "react-hook-form"

import { type BookingResult, submitBooking } from "@/app/actions/booking"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { bookingTimes } from "@/content/booking"
import { privacyHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"
import type { Clinic, DoctorOption, ServiceOption } from "@/lib/content"
import { type BookingData, type BookingInput, bookingModes, bookingSchema } from "@/lib/validation"

import { FormSelect } from "./FormSelect"
import { PhoneInput } from "./PhoneInput"
import { SlotPicker } from "./SlotPicker"

type BookingFormProps = {
  services: ServiceOption[]
  doctors: DoctorOption[]
  phone: Clinic["phone"]
  defaultService?: string
  // Имя и телефон из кабинета, чтобы не вводить их заново.
  contact?: BookingContact
}

export type BookingContact = { name: string; phone: string }

// Пустое значение список показал бы как «не выбрано», поэтому у любого врача своё.
const anyDoctor = "any"

export function BookingForm({ services, doctors, phone, defaultService = "", contact }: BookingFormProps) {
  const t = useTranslations("booking")
  const locale = useLocale() as Locale
  const id = useId()
  const [result, setResult] = useState<BookingResult | null>(null)
  // Меняется, когда свободное время нужно загрузить заново.
  const [attempt, setAttempt] = useState(0)
  const successRef = useRef<HTMLDivElement>(null)

  const phoneLink = () => (
    <a href={phone.href} className="font-semibold whitespace-nowrap underline underline-offset-4">
      {phone.display}
    </a>
  )

  const {
    register,
    control,
    getValues,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingInput, unknown, BookingData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      name: contact?.name ?? "",
      phone: contact?.phone ?? "",
      service: defaultService,
      time: "",
      consent: false,
      website: "",
      mode: "slot",
      doctor: "",
      slot: "",
    },
  })
  const [mode, service, doctor] = useWatch({ control, name: ["mode", "service", "doctor"] })
  const doctorOptions = doctors.filter(({ services: list }) => list.includes(service))

  // После отправки форма исчезает: переводим фокус на "Спасибо", чтобы его прочитал скринридер.
  useEffect(() => {
    if (result === "success") successRef.current?.focus()
  }, [result])

  const onSubmit = handleSubmit(async () => {
    setResult(null)
    try {
      // Отправляем значения как введены: сервер проверяет их сам той же схемой.
      const response = await submitBooking(getValues(), locale)
      setResult(response)
      if (response === "busy") {
        setValue("slot", "")
        setAttempt((value) => value + 1)
      }
    } catch {
      // Нет сети или сервер не ответил.
      setResult("failed")
    }
  })

  if (result === "success") {
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="flex flex-col items-start gap-3 py-4 outline-none">
        <CircleCheck className="size-12 text-brand" aria-hidden="true" />
        <p className="text-2xl font-bold">{t(mode === "slot" ? "slotSuccessTitle" : "successTitle")}</p>
        <p>{t.rich(mode === "slot" ? "slotSuccessText" : "successText", { phone: phoneLink })}</p>
      </div>
    )
  }

  const timeOptions = bookingTimes.map((time) => ({ value: time.value, label: time.label[locale] }))
  const errorText = (field: "name" | "phone" | "consent" | "service" | "slot") => {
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

  const select = (name: "service" | "time" | "doctor", options: ServiceOption[], label: string) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`${id}-${name}`}>{label}</Label>
      <Controller
        control={control}
        name={name}
        render={({ field }) => (
          <FormSelect
            id={`${id}-${name}`}
            ref={field.ref}
            onBlur={field.onBlur}
            options={options}
            value={name === "doctor" ? field.value || anyDoctor : field.value}
            placeholder={name === "doctor" ? "" : t(`${name}Placeholder`)}
            invalid={name === "service" && Boolean(errors.service)}
            errorId={name === "service" && errors.service ? `${id}-service-error` : undefined}
            onChange={(value) => {
              field.onChange(value === anyDoctor ? "" : value)
              if (name === "time") return
              // Выбранное время относилось к прежней услуге или врачу.
              setValue("slot", "")
              if (name === "service") setValue("doctor", "")
            }}
          />
        )}
      />
      {name === "service" ? errorText("service") : null}
    </div>
  )

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <fieldset>
        <legend className="sr-only">{t("mode")}</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
          {bookingModes.map((value) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-2 text-center text-sm font-semibold text-muted-foreground has-checked:bg-card has-checked:text-foreground has-checked:shadow-soft has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" value={value} className="sr-only" {...register("mode")} />
              {t(`modes.${value}`)}
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "slot" ? (
        <>
          {select("service", services, t("serviceRequired"))}
          {service ? (
            <>
              {select("doctor", [{ value: anyDoctor, label: t("anyDoctor") }, ...doctorOptions], t("doctor"))}
              <Controller
                control={control}
                name="slot"
                render={({ field }) => (
                  <SlotPicker
                    key={`${service}:${doctor}:${attempt}`}
                    service={service}
                    doctor={doctor}
                    value={field.value}
                    onChange={field.onChange}
                    invalid={Boolean(errors.slot)}
                    errorId={errors.slot ? `${id}-slot-error` : undefined}
                  />
                )}
              />
              {errorText("slot")}
            </>
          ) : null}
        </>
      ) : null}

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
            <PhoneInput id={`${id}-phone`} {...errorProps("phone")} {...field} />
          )}
        />
        {errorText("phone")}
      </div>

      {mode === "callback" ? (
        <>
          {select("service", services, t("service"))}
          {select("time", timeOptions, t("time"))}
        </>
      ) : null}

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

      {result ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {t.rich(result, { phone: phoneLink })}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={isSubmitting} className="w-full">
        {isSubmitting ? <LoaderCircle className="animate-spin" aria-hidden="true" /> : null}
        {isSubmitting ? t("submitting") : t("submit")}
      </Button>
    </form>
  )
}
