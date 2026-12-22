"use client"

import { useState, useTransition } from "react"

import { deleteReview, type SaveResult, saveReview } from "@/app/actions/content"
import { Button } from "@/components/ui/button"
import { contentText } from "@/content/admin"
import type { ReviewFields } from "@/lib/content-schema"

import { EditForm, LocalizedField, NumberField, openPage, TextField } from "./fields"

const text = contentText.reviews

// id null - новый отзыв.
export function ReviewEditor({ id, initial }: { id: string | null; initial: ReviewFields }) {
  const [fields, setFields] = useState(initial)
  const [error, setError] = useState<Exclude<SaveResult, "saved"> | null>(null)
  const [pending, startTransition] = useTransition()
  const set = (part: Partial<ReviewFields>) => setFields((current) => ({ ...current, ...part }))
  const toList = () => openPage("/admin/reviews")

  const remove = (reviewId: string) => {
    if (!window.confirm(text.confirm)) return
    startTransition(async () => {
      const result = await deleteReview(reviewId).catch(() => "failed" as const)
      if (result === "saved") toList()
      else setError(result)
    })
  }

  return (
    <>
      <EditForm save={() => saveReview(id, fields)} onSaved={id === null ? toList : undefined}>
        <TextField label={text.name} value={fields.name} onChange={(name) => set({ name })} maxLength={100} />
        <NumberField
          label={text.rating}
          value={fields.rating}
          onChange={(rating) => set({ rating })}
          min={1}
          max={5}
        />
        <TextField label={text.date} type="date" value={fields.date} onChange={(date) => set({ date })} />
        <LocalizedField
          label={text.text}
          value={fields.text}
          onChange={(value) => set({ text: value })}
          maxLength={2000}
          rows={5}
        />
      </EditForm>
      {id === null ? null : (
        <Button variant="destructive" disabled={pending} onClick={() => remove(id)} className="self-start">
          {text.delete}
        </Button>
      )}
      {error ? <p role="alert">{contentText.results[error]}</p> : null}
    </>
  )
}
