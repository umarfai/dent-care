"use client"

import { createContext, useContext, useState } from "react"
import { LoaderCircle, XIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { bookingHref } from "@/content/clinic"
import { useRouter } from "@/i18n/navigation"
import type { Clinic, DoctorOption, ServiceOption } from "@/lib/content"

import type { BookingContact } from "./BookingForm"

type BookingFormComponent = typeof import("./BookingForm").BookingForm

type Booking = {
  // Открывает окно записи. Можно передать slug услуги, а также имя и телефон: они будут уже заполнены.
  open: (service?: string, contact?: BookingContact) => void
  // Загружает форму заранее, например когда на кнопку навели мышь.
  preload: () => Promise<void>
}

const BookingContext = createContext<Booking | null>(null)

export const useBooking = () => {
  const booking = useContext(BookingContext)
  if (!booking) throw new Error("useBooking работает только внутри BookingProvider")
  return booking
}

type BookingProviderProps = {
  services: ServiceOption[]
  doctors: DoctorOption[]
  phone: Clinic["phone"]
  children: React.ReactNode
}

// Одно окно записи на весь сайт: его открывает любая кнопка BookingButton.
// Форма тяжёлая, а нужна не всем, поэтому её код загружается отдельно от страницы.
export function BookingProvider({ services, doctors, phone, children }: BookingProviderProps) {
  const t = useTranslations("booking")
  const router = useRouter()
  const [Form, setForm] = useState<BookingFormComponent | null>(null)
  const [open, setOpen] = useState(false)
  const [service, setService] = useState<string>()
  const [contact, setContact] = useState<BookingContact>()

  const loadForm = async () => {
    const { BookingForm } = await import("./BookingForm")
    setForm(() => BookingForm)
  }
  // Ошибку здесь не показываем: при нажатии на кнопку загрузка повторится.
  const preload = () => loadForm().catch(() => {})

  const openBooking = (slug?: string, person?: BookingContact) => {
    setService(slug)
    setContact(person)
    setOpen(true)
    loadForm().catch(() => {
      // Код формы не загрузился: ведём к форме на главной.
      setOpen(false)
      router.push(bookingHref)
    })
  }

  return (
    <BookingContext value={{ open: openBooking, preload }}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="group/booking max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader className="pr-10">
            <DialogTitle>{t("title")}</DialogTitle>
            {/* После отправки (role="status" в форме) подсказка уже не нужна. */}
            <DialogDescription className="group-has-[[role=status]]/booking:hidden">{t("lead")}</DialogDescription>
          </DialogHeader>
          {Form ? (
            <Form services={services} doctors={doctors} phone={phone} defaultService={service} contact={contact} />
          ) : (
            <div className="flex min-h-96 items-center justify-center">
              <LoaderCircle className="size-8 animate-spin text-brand" aria-hidden="true" />
            </div>
          )}
          <DialogClose
            render={<Button variant="ghost" size="icon" aria-label={t("close")} className="absolute top-3 right-3" />}
          >
            <XIcon className="size-5" />
          </DialogClose>
        </DialogContent>
      </Dialog>
    </BookingContext>
  )
}
