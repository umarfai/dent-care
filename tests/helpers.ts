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

// Тесты идут одновременно, поэтому у каждой заявки свой номер: по нему её и находим.
export const randomDigits = () => `701${Math.floor(Math.random() * 1e7).toString().padStart(7, "0")}`

export const openBookingForm = async (page: Page, isMobile: boolean) => {
  await stubMap(page)
  await page.goto("/ru/prices")
  // На телефоне кнопка в нижней панели, на компьютере - в шапке.
  const area = isMobile ? page.locator("div.fixed.bottom-0") : page.getByRole("banner")
  await area.getByRole("link", { name: ru.common.book, exact: true }).click()
  const form = page.getByRole("dialog", { name: ru.booking.title })
  await expect(form.getByRole("button", { name: ru.booking.submit })).toBeVisible()
  return form
}

// Выбирает строку в открытом списке. Клик в самый миг открытия список может не заметить, поэтому
// повторяем, пока он не закроется.
export const pickOption = async (page: Page, name: string | RegExp) => {
  const option = page.getByRole("option", { name, exact: true })
  await expect(option).toBeVisible()
  await expect(async () => {
    if (await option.isVisible()) await option.click({ timeout: 1000 })
    await expect(page.getByRole("listbox")).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 10_000 })
}
