"use client"

import { createContext, useContext, useState } from "react"
import { XIcon } from "lucide-react"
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
import type { ServiceOption } from "@/content/services"

import { BookingForm } from "./BookingForm"

const BookingContext = createContext<((service?: string) => void) | null>(null)

// Открывает окно записи. Можно передать slug услуги, чтобы она была уже выбрана.
export const useOpenBooking = () => {
  const open = useContext(BookingContext)
  if (!open) throw new Error("useOpenBooking работает только внутри BookingProvider")
  return open
}

type BookingProviderProps = {
  services: ServiceOption[]
  children: React.ReactNode
}

// Одно окно записи на весь сайт: его открывает любая кнопка BookingButton.
export function BookingProvider({ services, children }: BookingProviderProps) {
  const t = useTranslations("booking")
  const [open, setOpen] = useState(false)
  const [service, setService] = useState<string>()

  const openBooking = (slug?: string) => {
    setService(slug)
    setOpen(true)
  }

  return (
    <BookingContext value={openBooking}>
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="group/booking max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <DialogHeader className="pr-10">
            <DialogTitle>{t("title")}</DialogTitle>
            {/* После отправки (role="status" в форме) подсказка уже не нужна. */}
            <DialogDescription className="group-has-[[role=status]]/booking:hidden">{t("lead")}</DialogDescription>
          </DialogHeader>
          <BookingForm services={services} defaultService={service} />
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
