import Link from "next/link"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { contentText as text } from "@/content/admin"
import { cn } from "@/lib/utils"

type Item = { href: string; title: string; subtitle: string; hidden?: boolean }

// Список услуг, врачей или отзывов со ссылками на правку.
export function ContentList({ items, addHref, empty }: { items: Item[]; addHref: string; empty?: string }) {
  return (
    <>
      <Link href={addHref} prefetch={false} className={cn(buttonVariants(), "self-start")}>
        {text.add}
      </Link>
      {items.length === 0 ? <p>{empty}</p> : null}
      <ul className="flex flex-col gap-3">
        {items.map(({ href, title, subtitle, hidden }) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-card p-4 shadow-soft outline-none hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold break-words">{title}</span>
                <span className="text-sm text-muted-foreground">{subtitle}</span>
              </span>
              {hidden ? <Badge variant="secondary">{text.hiddenBadge}</Badge> : null}
            </Link>
          </li>
        ))}
      </ul>
    </>
  )
}
