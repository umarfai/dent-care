import { expect, test } from "@playwright/test"

import seed from "../supabase/seed/content.json"

import { collectErrors, messages, stubMap } from "./helpers"

const { ru } = messages

test("тёмная тема включается кнопкой и запоминается", async ({ page }) => {
  await stubMap(page)
  const errors = collectErrors(page)
  await page.goto("/ru")
  const html = page.locator("html")
  await expect(html).not.toHaveClass(/dark/)
  await page.getByRole("button", { name: ru.common.theme }).filter({ visible: true }).click()
  await expect(html).toHaveClass(/dark/)
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(11, 22, 24)")

  await page.goto("/kk/prices")
  await expect(html).toHaveClass(/dark/)
  await page.getByRole("button", { name: messages.kk.common.theme }).filter({ visible: true }).click()
  await page.reload()
  await expect(html).not.toHaveClass(/dark/)
  expect(errors).toEqual([])
})

test("шапка помещается на узком компьютере", async ({ page, isMobile }) => {
  test.skip(isMobile)
  await stubMap(page)
  await page.setViewportSize({ width: 1024, height: 700 })
  for (const locale of ["ru", "kk"]) {
    await page.goto(`/${locale}/prices`)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), locale).toBe(true)
    // Название клиники в одну строку.
    const logo = await page.getByRole("banner").getByRole("link").first().boundingBox()
    expect(logo?.height, locale).toBeLessThanOrEqual(44)
  }
})

test.describe("тёмная тема на устройстве", () => {
  test.use({ colorScheme: "dark" })

  test("сайт сразу открывается тёмным", async ({ page }) => {
    await page.goto("/ru/prices")
    await expect(page.locator("html")).toHaveClass(/dark/)
  })
})

test("соцсети показаны значками с названием для скринридера", async ({ page }) => {
  await stubMap(page)
  await page.goto("/ru/contacts")
  for (const area of [page.getByRole("contentinfo"), page.getByRole("main")]) {
    for (const { name, href } of seed.clinic[0].socials) {
      const link = area.getByRole("link", { name, exact: true })
      await expect(link).toHaveAttribute("href", href)
      await expect(link.locator("svg")).toBeVisible()
      await expect(link).toHaveText("")
    }
  }
})
