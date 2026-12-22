import { Phone } from "lucide-react"
import { getTranslations } from "next-intl/server"

import { buttonVariants } from "@/components/ui/button"
import { bookingHref, clinic } from "@/content/clinic"
import { Link } from "@/i18n/navigation"
import { cn } from "@/lib/utils"

// Липкая нижняя панель на мобильном: "Позвонить" | "Записаться". На планшете и десктопе скрыта.
export async function MobileBar() {
  const t = await getTranslations("common")

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-background/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-overlay backdrop-blur md:hidden">
      <div className="grid grid-cols-2 gap-3">
        <a href={clinic.phone.href} className={cn(buttonVariants({ variant: "outline" }), "w-full")}>
          <Phone />
          {t("call")}
        </a>
        <Link href={bookingHref} className={cn(buttonVariants(), "w-full")}>
          {t("book")}
        </Link>
      </div>
    </div>
  )
}
