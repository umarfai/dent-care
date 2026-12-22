import { expect, type Page, test } from "@playwright/test"

import { messages, stubMap } from "./helpers"

// Блоки с анимацией изначально прозрачные: проверяем, что без анимации они всё равно видны.
const expectAllVisible = async (page: Page) => {
  const blocks = page.locator(".reveal")
  expect(await blocks.count()).toBeGreaterThan(0)
  await expect
    .poll(() => blocks.evaluateAll((items) => items.filter((item) => getComputedStyle(item).opacity !== "1").length))
    .toBe(0)
}

test("если анимация не загрузилась, блоки видны", async ({ page, request }) => {
  await stubMap(page)
  // Пропускаем только скрипты самой страницы. Всё, что догружается позже, "теряется" в сети.
  const html = await (await request.get("/ru")).text()
  await page.route("**/*.js", (route) => {
    const name = new URL(route.request().url()).pathname.split("/").pop() ?? ""
    return html.includes(name) ? route.continue() : route.abort()
  })
  await page.goto("/ru")

  await expect(page.locator("html")).toHaveAttribute("data-reveal", "off")
  await expectAllVisible(page)
})

test.describe("без JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("блоки и форма записи видны", async ({ page }) => {
    await stubMap(page)
    await page.goto("/ru")

    await expect(page.locator("#booking").getByRole("button", { name: messages.ru.booking.submit })).toBeVisible()
    await expectAllVisible(page)
  })
})
