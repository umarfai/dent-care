import { expect, test } from "@playwright/test"

import { navigation } from "@/content/clinic"

import { messages, openMenuOnMobile, stubMap } from "./helpers"

const { ru, kk } = messages

test.beforeEach(({ page }) => stubMap(page))

for (const { key, href } of navigation) {
  test(`меню ведёт в раздел ${href}`, async ({ page, isMobile }) => {
    await page.goto("/ru")
    const menu = await openMenuOnMobile(page, isMobile)
    await menu.getByRole("link", { name: ru.nav[key], exact: true }).click()

    await expect(page).toHaveURL(`/ru${href}`)
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(ru.pages[key].title)
    if (isMobile) await expect(menu).toBeHidden()
  })
}

test("логотип возвращает на главную", async ({ page }) => {
  await page.goto("/ru/prices")
  await page.getByRole("banner").getByRole("link", { name: ru.nav.home }).click()

  await expect(page).toHaveURL("/ru")
})

test("адрес без языка ведёт на русскую версию", async ({ page }) => {
  await page.goto("/")

  await expect(page).toHaveURL("/ru")
})

test("переключатель языка открывает ту же страницу на другом языке", async ({ page, isMobile }) => {
  await page.goto("/ru/prices")
  const menu = await openMenuOnMobile(page, isMobile)
  await menu.getByRole("link", { name: ru.language.kk }).click()

  await expect(page).toHaveURL("/kk/prices")
  await expect(page.locator("html")).toHaveAttribute("lang", "kk")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(kk.pages.prices.title)
})
