"use client"

import type { ComponentProps } from "react"

import { Input } from "@/components/ui/input"
import { formatPhone, maskPhone } from "@/lib/phone"

const emptyPhone = formatPhone("")

type PhoneInputProps = Omit<ComponentProps<typeof Input>, "value" | "onChange" | "onBlur"> & {
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
}

// Поле телефона с маской +7 (700) 000-00-00.
export function PhoneInput({ value, onChange, onBlur, ...props }: PhoneInputProps) {
  return (
    <Input
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      placeholder="+7 (700) 000-00-00"
      aria-required="true"
      {...props}
      value={value}
      onFocus={() => {
        if (!value) onChange(emptyPhone)
      }}
      onBlur={() => {
        if (value === emptyPhone) onChange("")
        onBlur?.()
      }}
      onChange={(event) => {
        const input = event.target
        const next = maskPhone(input.value, input.selectionStart ?? input.value.length, value)
        onChange(next.value)
        // React ставит курсор в конец, если значение изменилось: возвращаем его на место.
        requestAnimationFrame(() => {
          if (document.activeElement === input) input.setSelectionRange(next.caret, next.caret)
        })
      }}
    />
  )
}
