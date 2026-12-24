import { LogoMark } from "@/components/layout/LogoMark"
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
      <LogoMark />
      <span>{clinicName}</span>
    </Link>
  )
}
