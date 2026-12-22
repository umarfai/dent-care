"use client"

import { useState } from "react"

import { savePrices } from "@/app/actions/content"
import { contentText } from "@/content/admin"
import type { PriceItem } from "@/lib/content-schema"

import { CheckField, EditForm, ListField, LocalizedField, NumberField } from "./fields"

const text = contentText.prices

// Цены одной услуги. service null - «Консультация и диагностика».
export function PriceEditor({ service, title, initial }: { service: string | null; title: string; initial: PriceItem[] }) {
  const [items, setItems] = useState(initial)
  // Что уже лежит в базе: по этому списку понятно, какие строки удалены.
  const [savedIds, setSavedIds] = useState(() => initial.map(({ id }) => id))
  const ids = items.map(({ id }) => id)

  return (
    <EditForm
      label={title}
      save={() => savePrices(service, items, savedIds.filter((id) => !ids.includes(id)))}
      onSaved={() => setSavedIds(ids)}
    >
      {items.length === 0 ? <p>{text.empty}</p> : null}
      <ListField
        items={items}
        onChange={setItems}
        create={() => ({ id: crypto.randomUUID(), name: { ru: "", kk: "" }, price: 0, is_from: false })}
        max={50}
      >
        {(item, change) => (
          <>
            <LocalizedField label={text.name} value={item.name} onChange={(name) => change({ name })} maxLength={200} />
            <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
              <NumberField
                label={text.price}
                value={item.price}
                onChange={(price) => change({ price })}
                min={0}
                max={100_000_000}
                inputMode="numeric"
              />
              <CheckField label={text.from} checked={item.is_from} onChange={(is_from) => change({ is_from })} />
            </div>
          </>
        )}
      </ListField>
    </EditForm>
  )
}
