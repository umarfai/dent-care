"use client"

import { bookingHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"

import { useOpenBooking } from "./BookingProvider"

type BookingButtonProps = {
  service?: string
  className?: string
  onClick?: () => void
  children: React.ReactNode
}

// Кнопка "Записаться": открывает окно записи. Без JavaScript ведёт к форме на главной.
export function BookingButton({ service, className, onClick, children }: BookingButtonProps) {
  const openBooking = useOpenBooking()

  return (
    <Link
      href={bookingHref}
      aria-haspopup="dialog"
      className={className}
      onClick={(event) => {
        // Ctrl/Cmd + клик оставляем браузеру: открыть в новой вкладке.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        onClick?.()
        openBooking(service)
      }}
    >
      {children}
    </Link>
  )
}
