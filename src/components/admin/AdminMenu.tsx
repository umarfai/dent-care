"use client"

import { LogOut, MenuIcon, XIcon } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { type ReactNode, Suspense, useState } from "react"

import { signOut } from "@/app/actions/admin"
import { LogoMark } from "@/components/layout/LogoMark"
import { ThemeToggle } from "@/components/layout/ThemeToggle"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { adminMenu, adminText, contentText } from "@/content/admin"
import { clinicName } from "@/content/clinic"
import { cn } from "@/lib/utils"

type SectionsProps = { pathname?: string; onNavigate?: () => void }

// Страница врача или услуги подсвечивает свой раздел, а «Заявки» (/admin) - только саму себя.
const isActive = (href: string, pathname?: string) =>
  pathname === href || (href !== "/admin" && Boolean(pathname?.startsWith(`${href}/`)))

function Sections({ pathname, onNavigate }: SectionsProps) {
  return (
    <nav aria-label={contentText.navLabel} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-4">
      {adminMenu.map(({ title, items }) => (
        <div key={title}>
          <p className="px-3 pb-2 text-sm text-muted-foreground">{title}</p>
          <ul className="flex flex-col gap-1">
            {items.map(({ href, label, icon: Icon }) => {
              const active = isActive(href, pathname)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    // Без предзагрузки: каждая ссылка лишний раз проверяла бы вход.
                    prefetch={false}
                    aria-current={active ? "page" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                      active
                        ? "bg-secondary text-secondary-foreground"
                        : "text-muted-foreground hover:bg-accent hover:text-foreground"
                    )}
                  >
                    <Icon className="size-5 shrink-0" aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function CurrentSections({ onNavigate }: SectionsProps) {
  return <Sections pathname={usePathname()} onNavigate={onNavigate} />
}

function MenuBody({ email, onNavigate }: { email: ReactNode; onNavigate?: () => void }) {
  return (
    <>
      {/* Адрес страницы известен не сразу: до этого меню показано без подсветки. */}
      <Suspense fallback={<Sections />}>
        <CurrentSections onNavigate={onNavigate} />
      </Suspense>
      <div className="flex flex-col gap-2 border-t border-border p-3">
        <div className="flex min-h-11 items-center justify-between gap-2 pl-3">
          <span className="min-w-0 truncate text-sm text-muted-foreground">{email}</span>
          <ThemeToggle label={adminText.theme} />
        </div>
        <form action={signOut}>
          <Button type="submit" variant="outline" className="w-full">
            <LogOut aria-hidden="true" />
            {adminText.signOut}
          </Button>
        </form>
      </div>
    </>
  )
}

const brand = (
  <span className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
    <LogoMark />
    {clinicName}
  </span>
)

// Меню админки: на компьютере закреплено слева, на телефоне и планшете выезжает по кнопке.
export function AdminMenu({ email }: { email: ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-background lg:flex">
        <div className="flex h-16 shrink-0 items-center px-6">{brand}</div>
        <MenuBody email={email} />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background px-4 md:px-6 lg:hidden">
        {brand}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger render={<Button variant="ghost" size="icon" aria-label={adminText.openMenu} />}>
            <MenuIcon className="size-6" />
          </SheetTrigger>
          <SheetContent side="left" showCloseButton={false} className="w-[85%] max-w-xs gap-0">
            <div className="flex h-16 shrink-0 items-center justify-between pr-3 pl-6">
              <SheetTitle>{adminText.title}</SheetTitle>
              <SheetClose render={<Button variant="ghost" size="icon" aria-label={adminText.closeMenu} />}>
                <XIcon className="size-6" />
              </SheetClose>
            </div>
            <MenuBody email={email} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
      </header>
    </>
  )
}
