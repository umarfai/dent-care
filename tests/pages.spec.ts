import { expect, test } from "@playwright/test"

import { cabinetHref, navigation, privacyHref } from "@/content/clinic"
import { routing } from "@/i18n/routing"

import seed from "../supabase/seed/content.json"

import { collectErrors, messages, stubMap } from "./helpers"

const paths = [
  "",
  ...navigation.map(({ href }) => href),
  ...seed.services.map(({ slug }) => `/services/${slug}`),
  ...seed.doctors.map(({ slug }) => `/doctors/${slug}`),
  privacyHref,
  cabinetHref,
]

for (const locale of routing.locales) {
  for (const path of paths) {
    test(`страница /${locale}${path} открывается без ошибок`, async ({ page, isMobile }) => {
      const errors = collectErrors(page)
      await stubMap(page)

      const response = await page.goto(`/${locale}${path}`)

      expect(response?.status()).toBe(200)
      await expect(page.locator("html")).toHaveAttribute("lang", locale)
      await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1)
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible()

      // null - размер экрана из настроек проекта. Узкий телефон и планшет проверяем заодно.
      for (const width of isMobile ? [null, 360] : [null, 768]) {
        if (width) await page.setViewportSize({ width, height: 1024 })
        await expect
          .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), {
            message: `горизонтальный скролл, ширина ${width ?? "проекта"}`,
          })
          .toBeLessThanOrEqual(0)
      }
      expect(errors).toEqual([])
    })
  }
}

// Блок обрезает лишнее сам, поэтому проверка на горизонтальный скролл такую ошибку не видит.
test("на узком телефоне верх главной не обрезан", async ({ page }) => {
  await stubMap(page)
  await page.setViewportSize({ width: 320, height: 640 })
  for (const locale of routing.locales) {
    await page.goto(`/${locale}`)
    const hero = page.locator("section").filter({ has: page.locator("#hero-title") })
    for (const item of await hero.locator("h1, p, a, button, dd, dt, img").all()) {
      const box = await item.boundingBox()
      expect(box && box.x + box.width, await item.innerText()).toBeLessThanOrEqual(320)
    }
  }
})

test("несуществующий адрес показывает страницу 404", async ({ page }) => {
  const response = await page.goto("/ru/takoy-stranicy-net")

  expect(response?.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.ru.pages.notFound.title)
})

// В группе списка <dl> могут стоять только <dt> и <dd>: иначе скринридер читает её неправильно.
for (const path of ["", "/contacts", "/services/caries"]) {
  test(`списки <dl> размечены правильно: /ru${path}`, async ({ page }) => {
    await stubMap(page)
    await page.goto(`/ru${path}`)

    await expect(page.locator("dl").first()).toBeVisible()
    await expect(page.locator("dl > :not(div, dt, dd), dl > div > :not(dt, dd)")).toHaveCount(0)
  })
}

test("в данные для поисковиков не попадают соцсети-заглушки", async ({ page }) => {
  await page.goto("/ru")
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "")

  expect(data["@type"]).toBe("Dentist")
  // В начальных данных нет ни одной настоящей страницы: только адреса соцсетей без имени и номер WhatsApp.
  expect(data.sameAs).toEqual([])
})
