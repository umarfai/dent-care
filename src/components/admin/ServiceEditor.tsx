"use client"

import { useState } from "react"

import { saveService } from "@/app/actions/content"
import { contentText, iconLabels } from "@/content/admin"
import type { ServiceFields } from "@/lib/content-schema"

import { CheckField, EditForm, ListField, LocalizedField, NumberField, openPage, PhotoField, SelectField, TextField } from "./fields"

const text = contentText.services
const empty = () => ({ ru: "", kk: "" })

type ServiceEditorProps = { slug: string | null; initial: ServiceFields; photoUrl: string }

// slug null - новая услуга.
export function ServiceEditor({ slug, initial, photoUrl }: ServiceEditorProps) {
  const [newSlug, setNewSlug] = useState("")
  const [fields, setFields] = useState(initial)
  const set = (part: Partial<ServiceFields>) => setFields((current) => ({ ...current, ...part }))

  return (
    <EditForm
      save={() => saveService(slug ?? newSlug, slug === null, fields)}
      onSaved={slug === null ? () => openPage("/admin/services") : undefined}
    >
      {slug === null ? (
        <TextField
          label={contentText.slug}
          hint={contentText.slugHint}
          value={newSlug}
          onChange={setNewSlug}
          pattern="[a-z0-9\-]+"
          maxLength={50}
          autoCapitalize="none"
        />
      ) : null}
      <LocalizedField label={text.title} value={fields.title} onChange={(title) => set({ title })} maxLength={100} />
      <LocalizedField
        label={text.short}
        value={fields.short}
        onChange={(short) => set({ short })}
        maxLength={300}
        rows={3}
      />
      <LocalizedField
        label={text.duration}
        value={fields.duration}
        onChange={(duration) => set({ duration })}
        maxLength={100}
      />
      <NumberField
        label={text.minutes}
        hint={text.minutesHint}
        value={fields.minutes}
        onChange={(minutes) => set({ minutes })}
        min={10}
        max={480}
        step={5}
      />
      <LocalizedField
        label={text.about}
        value={fields.about}
        onChange={(about) => set({ about })}
        maxLength={3000}
        rows={7}
      />
      <p className="text-sm text-muted-foreground">{text.pricesHint}</p>
      <PhotoField url={photoUrl} onChange={(photo) => set({ photo })} />
      <SelectField label={text.icon} value={fields.icon} options={iconLabels} onChange={(icon) => set({ icon })} />
      <ListField
        title={text.steps}
        items={fields.steps}
        onChange={(steps) => set({ steps })}
        create={() => ({ title: empty(), text: empty() })}
        max={20}
      >
        {(step, change) => (
          <>
            <LocalizedField
              label={text.stepTitle}
              value={step.title}
              onChange={(title) => change({ title })}
              maxLength={1000}
            />
            <LocalizedField
              label={text.stepText}
              value={step.text}
              onChange={(value) => change({ text: value })}
              maxLength={1000}
              rows={2}
            />
          </>
        )}
      </ListField>
      <ListField
        title={text.faq}
        items={fields.faq}
        onChange={(faq) => set({ faq })}
        create={() => ({ question: empty(), answer: empty() })}
        max={20}
      >
        {(item, change) => (
          <>
            <LocalizedField
              label={text.question}
              value={item.question}
              onChange={(question) => change({ question })}
              maxLength={2000}
            />
            <LocalizedField
              label={text.answer}
              value={item.answer}
              onChange={(answer) => change({ answer })}
              maxLength={2000}
              rows={4}
            />
          </>
        )}
      </ListField>
      <NumberField
        label={contentText.position}
        hint={contentText.positionHint}
        value={fields.position}
        onChange={(position) => set({ position })}
        min={0}
        max={10000}
      />
      <CheckField label={contentText.hidden} checked={fields.hidden} onChange={(hidden) => set({ hidden })} />
    </EditForm>
  )
}
