"use client"

import { useSyncExternalStore } from "react"

import { contentText as text } from "@/content/admin"
import type { Localized } from "@/lib/content-schema"
import { cn } from "@/lib/utils"

export type ContentLanguage = keyof Localized
export const contentLanguages: ContentLanguage[] = ["ru", "kk"]

const storageKey = "admin-language"
const listeners = new Set<() => void>()
let current: ContentLanguage | null = null

const read = (): ContentLanguage => {
  if (current) return current
  try {
    current = localStorage.getItem(storageKey) === "kk" ? "kk" : "ru"
  } catch {
    // Хранилище закрыто (приватный режим): выбор живёт до перезагрузки.
    current = "ru"
  }
  return current
}

export const setContentLanguage = (language: ContentLanguage) => {
  current = language
  try {
    localStorage.setItem(storageKey, language)
  } catch {
    // См. read.
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// На каком языке сейчас показаны тексты сайта в формах. Сервер выбора не знает и отдаёт русский.
export const useContentLanguage = () => useSyncExternalStore(subscribe, read, () => "ru" as const)

// Переключатель РУС / КАЗ. Меняет только поля с текстами сайта, сама админка на русском.
export function ContentLanguageSwitch() {
  const language = useContentLanguage()
  return (
    <div role="group" aria-label={text.languageSwitch} className="flex items-center rounded-full bg-muted p-1">
      {contentLanguages.map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === language}
          aria-label={text.languageNames[value]}
          onClick={() => setContentLanguage(value)}
          className={cn(
            "flex h-9 min-w-11 cursor-pointer items-center justify-center rounded-full px-3 text-sm font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
            value === language
              ? "bg-background text-foreground shadow-soft"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {text.languageShort[value]}
        </button>
      ))}
    </div>
  )
}
