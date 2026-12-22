import { expect, type Page } from "@playwright/test"

import kk from "@/messages/kk.json"
import ru from "@/messages/ru.json"

export const messages = { ru, kk }

// Карту не загружаем: тесты не должны зависеть от чужого сайта.
export const stubMap = (page: Page) =>
  page.route("https://www.openstreetmap.org/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>map</title>" })
  )

// Собирает ошибки страницы: из консоли и необработанные исключения.
export const collectErrors = (page: Page) => {
  const errors: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text())
  })
  page.on("pageerror", (error) => errors.push(error.message))
  return errors
}

// На телефоне меню и переключатель языка спрятаны за кнопкой.
export const openMenuOnMobile = async (page: Page, isMobile: boolean) => {
  if (!isMobile) return page.getByRole("banner")
  await page.getByRole("button", { name: ru.nav.openMenu }).click()
  const menu = page.getByRole("dialog", { name: ru.nav.menuTitle })
  await expect(menu).toBeVisible()
  return menu
}
