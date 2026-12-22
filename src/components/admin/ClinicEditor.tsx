"use client"

import { useState } from "react"

import { saveClinic } from "@/app/actions/content"
import { contentText, weekdayLabels } from "@/content/admin"
import { type ClinicFields, weekdays } from "@/lib/content-schema"

import { CheckField, EditForm, ListField, LocalizedField, NumberField, TextField } from "./fields"

const text = contentText.clinic

export function ClinicEditor({ initial }: { initial: ClinicFields }) {
  const [fields, setFields] = useState(initial)
  const set = (part: Partial<ClinicFields>) => setFields((current) => ({ ...current, ...part }))

  return (
    <EditForm save={() => saveClinic(fields)}>
      <TextField
        label={text.phone}
        type="tel"
        value={fields.phone}
        onChange={(phone) => set({ phone })}
        maxLength={30}
      />
      <TextField
        label={text.email}
        type="email"
        value={fields.email}
        onChange={(email) => set({ email })}
        maxLength={200}
      />
      <LocalizedField label={text.city} value={fields.city} onChange={(city) => set({ city })} maxLength={100} />
      <LocalizedField
        label={text.address}
        value={fields.address}
        onChange={(address) => set({ address })}
        maxLength={300}
      />
      <ListField
        title={text.schedule}
        items={fields.schedule}
        onChange={(schedule) => set({ schedule })}
        create={() => ({ weekdays: [], opens: "09:00", closes: "18:00" })}
        max={7}
      >
        {(row, change) => (
          <>
            <div role="group" aria-label={text.days} className="flex flex-wrap gap-x-5">
              {weekdays.map((day) => (
                <CheckField
                  key={day}
                  label={weekdayLabels[day]}
                  checked={row.weekdays.includes(day)}
                  onChange={(checked) =>
                    change({ weekdays: weekdays.filter((item) => (item === day ? checked : row.weekdays.includes(item))) })
                  }
                />
              ))}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <TextField label={text.opens} type="time" value={row.opens} onChange={(opens) => change({ opens })} />
              <TextField label={text.closes} type="time" value={row.closes} onChange={(closes) => change({ closes })} />
            </div>
          </>
        )}
      </ListField>
      <div role="group" aria-label={text.map} className="flex flex-col gap-4">
        <h2 className="text-xl font-bold">{text.map}</h2>
        <p className="text-sm text-muted-foreground">{text.mapHint}</p>
        <div className="grid grid-cols-2 gap-4">
          <NumberField
            label={text.latitude}
            value={fields.latitude}
            onChange={(latitude) => set({ latitude })}
            min={-90}
            max={90}
            step="any"
          />
          <NumberField
            label={text.longitude}
            value={fields.longitude}
            onChange={(longitude) => set({ longitude })}
            min={-180}
            max={180}
            step="any"
          />
        </div>
      </div>
      <ListField
        title={text.socials}
        items={fields.socials}
        onChange={(socials) => set({ socials })}
        create={() => ({ name: "", href: "" })}
        max={10}
      >
        {(social, change) => (
          <>
            <TextField label={text.socialName} value={social.name} onChange={(name) => change({ name })} maxLength={50} />
            <TextField
              label={text.socialHref}
              type="url"
              pattern="https://.+"
              value={social.href}
              onChange={(href) => change({ href })}
              maxLength={300}
            />
          </>
        )}
      </ListField>
    </EditForm>
  )
}
