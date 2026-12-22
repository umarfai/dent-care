"use client"

import { useState } from "react"

import { saveDoctor } from "@/app/actions/content"
import { contentText } from "@/content/admin"
import type { DoctorFields } from "@/lib/content-schema"

import { CheckField, EditForm, ListField, LocalizedField, NumberField, openPage, PhotoField, TextField } from "./fields"

const text = contentText.doctors

type DoctorEditorProps = {
  slug: string | null
  initial: DoctorFields
  photoUrl: string
  services: { slug: string; title: string }[]
}

// slug null - новый врач.
export function DoctorEditor({ slug, initial, photoUrl, services }: DoctorEditorProps) {
  const [newSlug, setNewSlug] = useState("")
  const [fields, setFields] = useState(initial)
  const set = (part: Partial<DoctorFields>) => setFields((current) => ({ ...current, ...part }))

  return (
    <EditForm
      save={() => saveDoctor(slug ?? newSlug, slug === null, fields)}
      onSaved={slug === null ? () => openPage("/admin/doctors") : undefined}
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
      <LocalizedField label={text.name} value={fields.name} onChange={(name) => set({ name })} maxLength={100} />
      <LocalizedField label={text.role} value={fields.role} onChange={(role) => set({ role })} maxLength={100} />
      <NumberField
        label={text.experience}
        value={fields.experience}
        onChange={(experience) => set({ experience })}
        min={0}
        max={70}
      />
      <PhotoField url={photoUrl} onChange={(photo) => set({ photo })} />
      <LocalizedField
        label={text.about}
        value={fields.about}
        onChange={(about) => set({ about })}
        maxLength={3000}
        rows={5}
      />
      <ListField
        title={text.education}
        items={fields.education}
        onChange={(education) => set({ education })}
        create={() => ({ year: "", title: { ru: "", kk: "" } })}
        max={20}
      >
        {(item, change) => (
          <>
            <TextField
              label={text.year}
              value={item.year}
              onChange={(year) => change({ year })}
              pattern="\d{4}"
              maxLength={4}
              inputMode="numeric"
            />
            <LocalizedField
              label={text.educationTitle}
              value={item.title}
              onChange={(title) => change({ title })}
              maxLength={300}
            />
          </>
        )}
      </ListField>
      <div role="group" aria-label={text.services}>
        <h2 className="mb-2 text-xl font-bold">{text.services}</h2>
        {services.map((service) => (
          <CheckField
            key={service.slug}
            label={service.title}
            checked={fields.services.includes(service.slug)}
            onChange={(checked) =>
              set({
                services: checked
                  ? [...fields.services, service.slug]
                  : fields.services.filter((item) => item !== service.slug),
              })
            }
          />
        ))}
      </div>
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
