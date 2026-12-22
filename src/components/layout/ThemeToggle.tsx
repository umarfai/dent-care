"use client"

import { Moon, Sun } from "lucide-react"

import { Button } from "@/components/ui/button"

// Переключатель темы. Какой значок показать, решает CSS: сервер не знает, какая тема у посетителя.
export function ThemeToggle({ label }: { label: string }) {
  const toggle = () => {
    const dark = document.documentElement.classList.toggle("dark")
    try {
      localStorage.setItem("theme", dark ? "dark" : "light")
    } catch {
      // Хранилище закрыто (приватный режим): тема сменится только до перезагрузки.
    }
  }

  return (
    <Button variant="ghost" size="icon" aria-label={label} title={label} onClick={toggle}>
      <Moon className="size-5 dark:hidden" aria-hidden="true" />
      <Sun className="hidden size-5 dark:block" aria-hidden="true" />
    </Button>
  )
}
