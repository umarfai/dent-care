"use client"

import { bookingHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"

import type { BookingContact } from "./BookingForm"
import { useBooking } from "./BookingProvider"

type BookingButtonProps = {
  service?: string
  contact?: BookingContact
  className?: string
  onClick?: () => void
  children: React.ReactNode
}

// Кнопка "Записаться": открывает окно записи. Без JavaScript ведёт к форме на главной.
export function BookingButton({ service, contact, className, onClick, children }: BookingButtonProps) {
  const booking = useBooking()

  return (
    <Link
      href={bookingHref}
      aria-haspopup="dialog"
      className={className}
      onPointerEnter={booking.preload}
      onFocus={booking.preload}
      onClick={(event) => {
        // Ctrl/Cmd + клик оставляем браузеру: открыть в новой вкладке.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onClick?.()
        booking.open(service, contact)
      }}
    >
      {children}
    </Link>
  )
}
