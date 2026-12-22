import { clinicName } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

type LogoProps = {
  label: string
  className?: string
}

// Логотип: значок зуба + название клиники. Ведёт на главную.
export function Logo({ label, className }: LogoProps) {
  return (
    <Link
      href="/"
      aria-label={label}
      className={cn(
        "inline-flex min-h-11 shrink-0 items-center whitespace-nowrap gap-2 rounded-full font-heading text-xl font-extrabold tracking-tight text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-secondary text-brand">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
          aria-hidden="true"
        >
          <path d="M12 5.5C10.5 4 8.5 3.5 7 3.5 4.5 3.5 3 5.5 3 8c0 2 .6 3.4 1.3 5 .8 1.8 1 3.6 1.3 5.6.3 1.6.9 2.4 1.9 2.4 1.3 0 1.7-1.4 2-3 .3-1.7.8-3 2.5-3s2.2 1.3 2.5 3c.3 1.6.7 3 2 3 1 0 1.6-.8 1.9-2.4.3-2 .5-3.8 1.3-5.6.7-1.6 1.3-3 1.3-5 0-2.5-1.5-4.5-4-4.5-1.5 0-3.5.5-5 2Z" />
        </svg>
      </span>
      <span>{clinicName}</span>
    </Link>
  )
}
