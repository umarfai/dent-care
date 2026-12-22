import { cn } from "@/lib/utils"

import { Reveal } from "./Reveal"

type SectionHeadingProps = {
  id: string
  title: string
  lead?: string
  action?: React.ReactNode
  className?: string
}

// Заголовок секции: h2, короткое пояснение и (необязательно) ссылка справа.
export function SectionHeading({ id, title, lead, action, className }: SectionHeadingProps) {
  return (
    <Reveal
      className={cn(
        "mb-10 flex flex-col gap-4 md:mb-12 md:flex-row md:items-end md:justify-between",
        className
      )}
    >
      <div className="max-w-2xl">
        <h2 id={id} className="text-3xl font-bold tracking-tight text-balance md:text-4xl lg:text-5xl">
          {title}
        </h2>
        {lead ? <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{lead}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </Reveal>
  )
}
