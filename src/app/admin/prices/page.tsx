import { AdminPage } from "@/components/admin/AdminPage"
import { PriceEditor } from "@/components/admin/PriceEditor"
import { Badge } from "@/components/ui/badge"
import { adminPages, contentText } from "@/content/admin"
import { listPrices, listServices } from "@/lib/admin-content"

export default function PricesPage() {
  return (
    <AdminPage title={adminPages.prices} localized>
      {async ({ supabase }) => {
        const [services, prices] = await Promise.all([listServices(supabase), listPrices(supabase)])
        const groups = [
          { service: null, title: contentText.prices.diagnostics, hidden: false },
          ...services.map(({ slug, title, hidden }) => ({ service: slug, title: title.ru, hidden })),
        ]
        return groups.map(({ service, title, hidden }) => {
          const items = prices.filter((item) => item.service === service)
          return (
            // Свёрнуто: иначе на телефоне до нужной услуги долго листать.
            <details key={service} className="rounded-2xl bg-card shadow-soft">
              <summary className="cursor-pointer rounded-2xl p-4 text-lg font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                {title} ({items.length}) {hidden ? <Badge variant="secondary">{contentText.hiddenBadge}</Badge> : null}
              </summary>
              <PriceEditor
                service={service}
                title={title}
                initial={items.map(({ id, name, price, is_from }) => ({ id, name, price, is_from }))}
              />
            </details>
          )
        })
      }}
    </AdminPage>
  )
}
