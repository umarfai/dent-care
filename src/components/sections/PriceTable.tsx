import { getLocale, getTranslations } from "next-intl/server"

import type { Locale } from "@/i18n/routing"
import type { PriceItem } from "@/lib/content-schema"
import { formatPrice } from "@/lib/format"

// Таблица "услуга - цена". labelledBy - id заголовка, который описывает таблицу.
export async function PriceTable({ items, labelledBy }: { items: PriceItem[]; labelledBy: string }) {
  const t = await getTranslations()
  const locale = (await getLocale()) as Locale

  const priceLabel = (item: PriceItem) => {
    if (item.price === 0) return t("pages.common.free")
    const price = formatPrice(item.price)
    return item.is_from ? t("home.services.from", { price }) : price
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-card shadow-soft ring-1 ring-border">
      <table aria-labelledby={labelledBy} className="w-full text-left">
        <thead className="sr-only">
          <tr>
            <th scope="col">{t("pages.prices.service")}</th>
            <th scope="col">{t("pages.prices.price")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-border not-last:border-b">
              <th scope="row" className="py-4 pr-4 pl-5 font-normal md:pl-6">
                {item.name[locale]}
              </th>
              <td className="py-4 pr-5 text-right font-bold whitespace-nowrap text-primary md:pr-6">
                {priceLabel(item)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
