"use client"

import { type Ref, useSyncExternalStore } from "react"

import { calendarText as text, statusLabels } from "@/content/admin"
import type { Appointment } from "@/lib/admin-calendar"
import { toClinicTime, toMinutes, toTime } from "@/lib/calendar"
import { cellMinutes, placeItems } from "@/lib/calendar-grid"
import { cn } from "@/lib/utils"

export type GridColumn = {
  key: string
  title: string
  subtitle: string
  date: string
  // Есть только у недели: заголовок открывает этот день.
  onOpen?: () => void
  isWorking: (from: number) => boolean
  items: Appointment[]
}

type CalendarGridProps = {
  columns: GridColumn[]
  hours: { from: number; to: number }
  busy: boolean
  // Вторая строка в блоке записи: услуга или врач.
  describe: (item: Appointment) => string
  colorOf: (doctor: string) => string
  isFocused: (item: Appointment) => boolean
  focusedRef: Ref<HTMLButtonElement>
  onCell: (column: GridColumn, time: string) => void
  onItem: (item: Appointment) => void
}

// Полчаса - 40 пикселей: помещаются две строки, время с именем и услуга.
const cellHeight = 40
const toPixels = (minutes: number) => (minutes / cellMinutes) * cellHeight

// Минуты от начала дня. Конец после полуночи обрезаем по концу дня.
export const spanOf = (item: Appointment) => {
  const [start, end] = [toClinicTime(item.starts_at), toClinicTime(item.ends_at)]
  return { from: toMinutes(start.time), to: end.date === start.date ? toMinutes(end.time) : 24 * 60 }
}

const minuteMs = 60_000
const everyMinute = (onChange: () => void) => {
  const timer = setInterval(onChange, 10_000)
  return () => clearInterval(timer)
}

// Слева часы, сверху врачи или дни. Прокручивается внутри рамки, часы и заголовки остаются на месте.
export function CalendarGrid({
  columns,
  hours,
  busy,
  describe,
  colorOf,
  isFocused,
  focusedRef,
  onCell,
  onItem,
}: CalendarGridProps) {
  const minute = useSyncExternalStore(
    everyMinute,
    () => Math.floor(Date.now() / minuteMs),
    () => null
  )
  const now = minute === null ? null : toClinicTime(new Date(minute * minuteMs))
  const cells = Array.from({ length: (hours.to - hours.from) / cellMinutes }, (_, index) => hours.from + index * cellMinutes)
  const height = toPixels(hours.to - hours.from)

  return (
    <div
      role="region"
      aria-label={text.grid}
      aria-busy={busy}
      tabIndex={0}
      className={cn(
        "max-h-[70dvh] overflow-auto rounded-2xl bg-card shadow-soft outline-none md:max-h-[80dvh] focus-visible:ring-3 focus-visible:ring-ring/50",
        busy && "opacity-60"
      )}
    >
      <div
        className="grid min-w-full"
        style={{ gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(7.25rem, 1fr))` }}
      >
        <div className="sticky top-0 left-0 z-30 border-b border-border bg-card" />
        {columns.map(({ key, title, subtitle, date, onOpen }) => (
          <div
            key={key}
            className={cn(
              "sticky top-0 z-20 min-w-0 border-b border-l border-border bg-card px-2 py-2 text-center text-sm",
              onOpen && now?.date === date && "text-primary"
            )}
          >
            {onOpen ? (
              <button
                type="button"
                aria-label={`${text.openDay}: ${title}`}
                onClick={onOpen}
                className="min-h-8 w-full rounded-md font-bold hover:bg-accent"
              >
                {title}
              </button>
            ) : (
              <h2 className="font-bold break-words">{title}</h2>
            )}
            {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
          </div>
        ))}

        <div className="sticky left-0 z-10 bg-card" style={{ height }}>
          {cells
            .filter((from) => from % 60 === 0)
            .map((from) => (
              <span
                key={from}
                className={cn(
                  "absolute right-2 text-xs text-muted-foreground",
                  from === hours.from ? "translate-y-0.5" : "-translate-y-1/2"
                )}
                style={{ top: toPixels(from - hours.from) }}
              >
                {toTime(from)}
              </span>
            ))}
        </div>

        {columns.map((column) => (
          <div key={column.key} className="relative min-w-0 border-l border-border" style={{ height }}>
            {/* С клавиатуры клетки не обходят, их слишком много: для этого есть кнопка «Записать пациента». */}
            {cells.map((from) => (
              <button
                key={from}
                type="button"
                tabIndex={-1}
                aria-label={`${text.newTitle}: ${column.title}, ${toTime(from)}`}
                onClick={() => onCell(column, toTime(from))}
                className={cn(
                  "group block w-full cursor-pointer border-b px-2 text-left text-xs text-primary hover:bg-accent",
                  from % 60 === 0 ? "border-dashed border-border/60" : "border-border",
                  !column.isWorking(from) && "bg-muted-foreground/10"
                )}
                style={{ height: cellHeight }}
              >
                <span aria-hidden className="opacity-0 group-hover:opacity-100">
                  + {toTime(from)}
                </span>
              </button>
            ))}

            {placeItems(column.items.map((item) => ({ item, ...spanOf(item) }))).map(({ item, from, to, lane, lanes }) => {
              const focused = isFocused(item)
              const start = toTime(from)
              return (
                <button
                  key={item.id}
                  ref={focused ? focusedRef : undefined}
                  type="button"
                  aria-label={`${start}, ${item.name}, ${describe(item)}, ${statusLabels[item.status]}`}
                  onClick={() => onItem(item)}
                  className={cn(
                    "absolute flex flex-col items-stretch justify-start overflow-hidden rounded-md border border-l-4 px-1.5 py-0.5 text-left text-xs leading-4 outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-ring",
                    colorOf(item.doctor),
                    item.status === "new" && "border-dashed",
                    item.status === "done" && "opacity-60",
                    focused && "ring-3 ring-primary"
                  )}
                  style={{
                    top: toPixels(from - hours.from) + 1,
                    height: toPixels(to - from) - 2,
                    left: `calc(${(lane / lanes) * 100}% + 2px)`,
                    width: `calc(${100 / lanes}% - 4px)`,
                  }}
                >
                  <span className="shrink-0 truncate font-bold">
                    {start} {item.name}
                  </span>
                  <span className="shrink-0 truncate">{describe(item)}</span>
                  {item.status === "new" ? <span className="shrink-0 truncate font-semibold">{statusLabels.new}</span> : null}
                </button>
              )
            })}

            {now?.date === column.date && toMinutes(now.time) >= hours.from && toMinutes(now.time) <= hours.to ? (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-0 border-t-2 border-destructive"
                style={{ top: toPixels(toMinutes(now.time) - hours.from) }}
              />
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}
