import { cn } from "@/lib/utils"

// Контейнер сайта: максимум 1200px, отступы 16 / 24 / 32px.
export function Container({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto w-full max-w-[1200px] px-4 md:px-6 lg:px-8", className)}
      {...props}
    />
  )
}
