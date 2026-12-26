"use client"

import {
  type ComponentProps,
  createContext,
  type FormEvent,
  type ReactNode,
  useContext,
  useId,
  useState,
  useTransition,
} from "react"
import Image from "next/image"
import { flushSync } from "react-dom"

import { type SaveResult, uploadPhoto } from "@/app/actions/content"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { contentText as text } from "@/content/admin"
import { type Localized, photoMaxBytes } from "@/lib/content-schema"

import { type ContentLanguage, contentLanguages, setContentLanguage, useContentLanguage } from "./content-language"

// Общие поля для форм контента. Подсказки даёт браузер (required, maxLength), настоящая проверка - на сервере.

const controlClass =
  "w-full rounded-md border border-input bg-background px-4 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"

type EditFormProps = {
  save: () => Promise<SaveResult>
  onSaved?: () => void
  label?: string
  messages?: Record<SaveResult, string>
  children: ReactNode
}

// Переход с полной загрузкой. Обычный переход Next.js хранит прошлую страницу вместе с набранным,
// и следующая форма «Добавить» открылась бы уже заполненной.
export const openPage = (path: string) => window.location.assign(path)

// Пока фото загружается, сохранять форму нельзя: в базу попало бы прежнее фото.
const UploadingContext = createContext<(uploading: boolean) => void>(() => {})

export function EditForm({ save, onSaved, label, messages = text.results, children }: EditFormProps) {
  const [result, setResult] = useState<SaveResult | null>(null)
  const [uploading, setUploading] = useState(false)
  const [pending, startTransition] = useTransition()

  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    startTransition(async () => {
      const response = await save().catch(() => "failed" as const)
      setResult(response)
      if (response === "saved") onSaved?.()
    })
  }

  return (
    // После любой правки прежнее «Сохранено» уже неверно: убираем его.
    <form aria-label={label} onSubmit={onSubmit} onChange={() => setResult(null)} onClick={() => setResult(null)}>
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-6 rounded-2xl bg-card p-4 shadow-soft md:p-6">
        <UploadingContext value={setUploading}>{children}</UploadingContext>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={pending || uploading}>
            {pending ? text.saving : text.save}
          </Button>
          {result === "saved" ? <p role="status">{messages.saved}</p> : null}
        </div>
        {result && result !== "saved" ? (
          <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
            {messages[result]}
          </p>
        ) : null}
      </fieldset>
    </form>
  )
}

type TextFieldProps = Omit<ComponentProps<"input">, "value" | "onChange"> & {
  label: string
  hint?: string
  value: string
  onChange: (value: string) => void
}

export function TextField({ label, hint, value, onChange, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        aria-describedby={hint ? `${id}-hint` : undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

type NumberFieldProps = Omit<TextFieldProps, "value" | "onChange" | "type"> & {
  value: number
  onChange: (value: number) => void
}

export function NumberField({ value, onChange, ...props }: NumberFieldProps) {
  // Набранное храним текстом: иначе поле нельзя очистить, чтобы ввести новое число.
  const [typed, setTyped] = useState(String(value))
  return (
    <TextField
      {...props}
      type="number"
      value={typed}
      onChange={(next) => {
        setTyped(next)
        onChange(Number(next))
      }}
    />
  )
}

type LocalizedFieldProps = {
  label: string
  value: Localized
  onChange: (value: Localized) => void
  maxLength: number
  rows?: number
}

type TextControl = HTMLInputElement | HTMLTextAreaElement

// Браузер не может показать подсказку у скрытого поля, и форма молча не сохранилась бы.
// Поэтому, если на видимом языке всё заполнено, а на другом нет, сразу открываем другой.
const revealInvalid = (control: TextControl, language: ContentLanguage) => {
  const invalid = control.form?.querySelectorAll<TextControl>("input:invalid, textarea:invalid, select:invalid") ?? []
  if ([...invalid].some((item) => !item.closest("[hidden]"))) return
  flushSync(() => setContentLanguage(language))
}

// Один текст на двух языках, на экране - только выбранный в шапке. rows - высота большого поля, без него поле в одну строку.
export function LocalizedField({ label, value, onChange, maxLength, rows }: LocalizedFieldProps) {
  const id = useId()
  const language = useContentLanguage()
  return (
    <>
      {contentLanguages.map((locale) => {
        const props = {
          id: `${id}-${locale}`,
          lang: locale,
          required: true,
          maxLength,
          value: value[locale],
          onChange: (event: { target: { value: string } }) => onChange({ ...value, [locale]: event.target.value }),
          onInvalid: (event: { currentTarget: TextControl }) => revealInvalid(event.currentTarget, locale),
        }
        return (
          <div key={locale} hidden={locale !== language} className="flex min-w-0 flex-col gap-2 [&[hidden]]:hidden">
            <Label htmlFor={props.id}>{label}</Label>
            {rows ? <textarea rows={rows} className={controlClass} {...props} /> : <Input {...props} />}
          </div>
        )
      })}
    </>
  )
}

type CheckFieldProps = { label: string; checked: boolean; onChange: (checked: boolean) => void }

export function CheckField({ label, checked, onChange }: CheckFieldProps) {
  return (
    <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 shrink-0 accent-primary"
      />
      {label}
    </label>
  )
}

type SelectFieldProps<T extends string> = {
  label: string
  value: T
  options: Record<T, string>
  onChange: (value: T) => void
  // Не даёт сохранить форму, пока выбран пустой вариант.
  required?: boolean
}

export function SelectField<T extends string>({ label, value, options, onChange, required }: SelectFieldProps<T>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className={`${controlClass} h-11`}
      >
        {(Object.entries(options) as [T, string][]).map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </div>
  )
}

type ListFieldProps<T> = {
  title?: string
  items: T[]
  onChange: (items: T[]) => void
  create: () => T
  max: number
  children: (item: T, change: (part: Partial<T>) => void) => ReactNode
}

// Список, где можно добавлять, удалять и переставлять строки: этапы, вопросы, цены, график.
export function ListField<T extends object>({ title, items, onChange, create, max, children }: ListFieldProps<T>) {
  // Свой ключ у каждой строки, чтобы при перестановке набранное не осталось в чужой строке.
  const [keys, setKeys] = useState(() => items.map((_, index) => index))
  const [nextKey, setNextKey] = useState(items.length)

  const move = (from: number, to: number) => {
    const swap = <V,>(list: V[]) => list.map((value, i) => (i === from ? list[to] : i === to ? list[from] : value))
    setKeys(swap(keys))
    onChange(swap(items))
  }

  return (
    <div role="group" aria-label={title} className="flex flex-col gap-4">
      {title ? <h2 className="text-xl font-bold">{title}</h2> : null}
      {items.map((item, index) => (
        <div
          key={keys[index]}
          role="group"
          aria-label={String(index + 1)}
          className="flex flex-col gap-4 rounded-xl border border-border p-4"
        >
          {children(item, (part) => onChange(items.map((old, i) => (i === index ? { ...old, ...part } : old))))}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="max-md:h-11" variant="ghost" disabled={index === 0} onClick={() => move(index, index - 1)}>
              {text.up}
            </Button>
            <Button
              size="sm"
              className="max-md:h-11"
              variant="ghost"
              disabled={index === items.length - 1}
              onClick={() => move(index, index + 1)}
            >
              {text.down}
            </Button>
            <Button
              size="sm"
              className="max-md:h-11"
              variant="destructive"
              onClick={() => {
                setKeys(keys.filter((_, i) => i !== index))
                onChange(items.filter((_, i) => i !== index))
              }}
            >
              {text.remove}
            </Button>
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        disabled={items.length >= max}
        className="self-start"
        onClick={() => {
          setKeys([...keys, nextKey])
          setNextKey(nextKey + 1)
          onChange([...items, create()])
        }}
      >
        {text.add}
      </Button>
    </div>
  )
}

// Фото с телефона весит 3-8 МБ. Уменьшаем его прямо в браузере, заодно пропадают скрытые данные о месте съёмки.
const shrinkPhoto = async (file: File) => {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Браузер не умеет обрабатывать фото")
  // У JPEG нет прозрачности: без этого прозрачный фон стал бы чёрным.
  context.fillStyle = "#ffffff"
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(image, 0, 0, canvas.width, canvas.height)

  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (blob && blob.size <= photoMaxBytes) return blob
  }
  throw new Error("Фото слишком большое")
}

type PhotoFieldProps = { url: string; onChange: (photo: string) => void }

export function PhotoField({ url, onChange }: PhotoFieldProps) {
  const id = useId()
  const [preview, setPreview] = useState(url)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const setUploading = useContext(UploadingContext)

  const upload = async (file: File) => {
    setError(null)
    setPending(true)
    setUploading(true)
    try {
      const form = new FormData()
      form.set("photo", await shrinkPhoto(file), "photo.jpg")
      const result = await uploadPhoto(form)
      if (typeof result === "string") {
        setError(result === "denied" ? text.results.denied : text.photoFailed)
        return
      }
      setPreview(result.url)
      onChange(result.photo)
    } catch {
      setError(text.photoFailed)
    } finally {
      setPending(false)
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{text.photo}</Label>
      <Image src={preview} alt="" width={160} height={200} className="h-50 w-40 rounded-xl bg-secondary object-cover" />
      <input
        id={id}
        type="file"
        accept="image/*"
        disabled={pending}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) upload(file)
        }}
        className="min-h-11 max-w-full py-2"
      />
      <p id={`${id}-hint`} role="status" className="text-sm text-muted-foreground">
        {pending ? text.photoUploading : text.photoHint}
      </p>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
