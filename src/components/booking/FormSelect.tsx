"use client"

import type { Ref } from "react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

type FormSelectProps = {
  id: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
  placeholder: string
  invalid?: boolean
  errorId?: string
  onBlur?: () => void
  ref?: Ref<HTMLButtonElement>
}

// Выпадающий список формы записи.
export function FormSelect({ id, options, value, onChange, placeholder, invalid, errorId, onBlur, ref }: FormSelectProps) {
  return (
    <Select items={options} value={value || null} onValueChange={(next) => onChange(next ?? "")}>
      <SelectTrigger
        id={id}
        ref={ref}
        onBlur={onBlur}
        aria-invalid={invalid}
        aria-describedby={errorId}
        className="w-full"
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value} className="min-h-11">
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
