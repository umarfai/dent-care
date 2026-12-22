"use client"

import { useState } from "react"
import { MenuIcon, Phone, XIcon } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

type MobileMenuProps = {
  items: { href: string; label: string }[]
  phone: { display: string; href: string }
  bookingHref: string
  labels: {
    open: string
    close: string
    title: string
    book: string
    call: string
  }
  languageSwitcher: React.ReactNode
}

// Бургер-меню для мобильного: выезжает справа (Sheet).
export function MobileMenu({ items, phone, bookingHref, labels, languageSwitcher }: MobileMenuProps) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon" aria-label={labels.open} />}>
        <MenuIcon className="size-6" />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-[85%] max-w-sm">
        <SheetHeader className="flex-row items-center justify-between pb-2">
          <SheetTitle>{labels.title}</SheetTitle>
          <SheetClose render={<Button variant="ghost" size="icon" aria-label={labels.close} />}>
            <XIcon className="size-6" />
          </SheetClose>
        </SheetHeader>

        <nav className="px-3">
          <ul className="flex flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={close}
                  className="flex min-h-12 items-center rounded-xl px-3 text-lg font-semibold outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="px-6">{languageSwitcher}</div>

        <SheetFooter>
          <a href={phone.href} className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
            <Phone />
            {phone.display}
          </a>
          <Link
            href={bookingHref}
            onClick={close}
            className={cn(buttonVariants({ size: "lg" }))}
          >
            {labels.book}
          </Link>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
