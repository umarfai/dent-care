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

      // null - размер экрана из настроек проекта. Планшет проверяем заодно с компьютером.
      for (const width of isMobile ? [null] : [null, 768]) {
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

test("несуществующий адрес показывает страницу 404", async ({ page }) => {
  const response = await page.goto("/ru/takoy-stranicy-net")

  expect(response?.status()).toBe(404)
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages.ru.pages.notFound.title)
})
