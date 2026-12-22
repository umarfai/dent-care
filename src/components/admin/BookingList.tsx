"use client"

import { type FormEvent, useState, useTransition } from "react"

import { type ActionError, searchBookings } from "@/app/actions/admin"
import { BookingCard } from "@/components/admin/BookingCard"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { bookingsText as text, statusLabels } from "@/content/admin"
import type { BookingPage } from "@/lib/admin-bookings"
import { type BookingFilters, bookingStatuses } from "@/lib/admin-validation"

type Filters = Omit<BookingFilters, "before">

const noFilters: Filters = { status: "", from: "", to: "", phone: "" }
const statusOptions = [
  { value: "", label: text.allStatuses },
  ...bookingStatuses.map((value) => ({ value, label: statusLabels[value] })),
]

// Фильтры не попадают в адрес страницы: иначе телефоны пациентов остались бы в истории браузера и журналах сервера.
export function BookingList({ firstPage }: { firstPage: BookingPage }) {
  const [filters, setFilters] = useState(noFilters)
  // «Показать ещё» продолжает последний поиск, даже если поля уже изменили.
  const [applied, setApplied] = useState(noFilters)
  const [page, setPage] = useState(firstPage)
  const [error, setError] = useState<ActionError | null>(null)
  const [pending, startTransition] = useTransition()

  const load = (next: Filters, append: boolean) =>
    startTransition(async () => {
      const last = append ? page.bookings.at(-1) : undefined
      const before = last ? { id: last.id, createdAt: last.createdAt } : null
      const result = await searchBookings({ ...next, before }).catch(() => "failed" as const)
      if (typeof result === "string") return setError(result)
      setError(null)
      setApplied(next)
      setPage(append ? { ...result, bookings: [...page.bookings, ...result.bookings] } : result)
    })

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    load(filters, false)
  }
  const set = (change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change }))

  return (
    <>
      <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl bg-card p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-status">{text.filterStatus}</Label>
          <Select
            items={statusOptions}
            value={filters.status}
            onValueChange={(status) => set({ status: status ?? "" })}
          >
            <SelectTrigger id="filter-status" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {statusOptions.map(({ value, label }) => (
                <SelectItem key={value} value={value} className="min-h-11">
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-from">{text.from}</Label>
          <Input id="filter-from" type="date" value={filters.from} onChange={(e) => set({ from: e.target.value })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-to">{text.to}</Label>
          <Input id="filter-to" type="date" value={filters.to} onChange={(e) => set({ to: e.target.value })} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-phone">{text.phone}</Label>
          <Input
            id="filter-phone"
            type="tel"
            maxLength={30}
            autoComplete="off"
            placeholder={text.phonePlaceholder}
            value={filters.phone}
            onChange={(e) => set({ phone: e.target.value })}
          />
        </div>
        <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-4">
          <Button type="submit" disabled={pending}>
            {text.search}
          </Button>
          <Button
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setFilters(noFilters)
              load(noFilters, false)
            }}
          >
            {text.reset}
          </Button>
        </div>
      </form>

      {error ? (
        <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {text.errors[error]}
        </p>
      ) : null}

      {page.bookings.length > 0 ? (
        <ul aria-busy={pending} className="flex flex-col gap-4">
          {page.bookings.map((booking) => (
            <li key={booking.id}>
              {/* Ключ: после нового поиска карточка показывает свежие данные из базы. */}
              <BookingCard key={`${booking.status}:${booking.note}`} booking={booking} />
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">{text.empty}</p>
      )}

      {page.hasMore ? (
        <Button variant="outline" disabled={pending} onClick={() => load(applied, true)} className="self-center">
          {text.more}
        </Button>
      ) : null}
    </>
  )
}
