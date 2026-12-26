import { expect, type Locator, type Page, test } from "@playwright/test"

import { adminPages, adminSections, contentText as text } from "@/content/admin"

import { forgeSession, openMenu, signIn, siteUrl } from "./admin-helpers"
import { messages } from "./helpers"
import { adminEmail, mockUrl, patientEmail } from "./mocks/config.mjs"

type Write = { table: string; method: string; body?: Record<string, unknown>; path?: string; size?: number }

const contentWrites = async (page: Page): Promise<Write[]> =>
  (await (await page.request.get(`${mockUrl}/requests`)).json()).contentWrites

// Страница обновляется в фоне при первом открытии, поэтому открываем её, пока не увидим новое.
const expectOnSite = (page: Page, path: string, value: string) =>
  expect.poll(async () => (await page.request.get(path)).text(), { message: path, timeout: 15_000 }).toContain(value)

const save = async (page: Page, form: Page | Locator = page) => {
  await form.getByRole("button", { name: text.save, exact: true }).click()
}

const chooseLanguage = (area: Page | Locator, language: "ru" | "kk") => {
  const page = "page" in area ? area.page() : area
  return page.getByRole("button", { name: text.languageNames[language], exact: true }).click()
}

// У обоих языков подпись одинаковая, видно только поле выбранного языка.
const languageField = (area: Page | Locator, label: string, language: "ru" | "kk") => {
  const page = "page" in area ? area.page() : area
  return area.getByLabel(label, { exact: true }).and(page.locator(`[lang="${language}"]`))
}

const fillBoth = async (area: Page | Locator, label: string, value: string) => {
  await chooseLanguage(area, "ru")
  await languageField(area, label, "ru").fill(value)
  await chooseLanguage(area, "kk")
  await languageField(area, label, "kk").fill(`${value} kk`)
}

const uniqueNumber = () => Math.floor(Math.random() * 1e6) + 1e6

test("гость и обычный пользователь не видят разделы контента", async ({ page, context }) => {
  const paths = [...adminSections.map(({ href }) => href), "/admin/services/caries", "/admin/doctors/new"]
  for (const path of paths) {
    await page.goto(path)
    await expect(page, path).toHaveURL("/admin/login")
  }
  for (const [email, method] of [
    [patientEmail, "password"],
    [adminEmail, "otp"],
  ]) {
    await forgeSession(context, email, method)
    for (const path of paths) {
      expect(await (await context.request.get(path)).text(), path).not.toContain(text.save)
    }
  }
})

test("новая цена появляется на сайте на обоих языках", async ({ page, isMobile }) => {
  // Телефон и компьютер проверяются одновременно, поэтому меняют разные услуги.
  const [slug, title] = isMobile ? ["veneers", "Виниры"] : ["whitening", "Отбеливание"]
  const price = uniqueNumber()
  const shown = new Intl.NumberFormat("ru-RU").format(price)

  await signIn(page)
  await openMenu(page)
  await page.getByRole("link", { name: adminPages.prices, exact: true }).click()
  await page.locator("summary", { hasText: title }).click()
  const form = page.getByRole("form", { name: title })
  // Оставляем одну цену: она же станет ценой «от» в карточке услуги.
  while ((await form.getByRole("button", { name: text.remove }).count()) > 1) {
    await form.getByRole("button", { name: text.remove }).last().click()
  }
  await form.getByLabel(text.prices.price).fill(String(price))
  await save(page, form)
  await expect(form.getByRole("status")).toHaveText(text.results.saved)
  // На телефоне нет горизонтальной прокрутки.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  for (const locale of ["ru", "kk"]) {
    for (const path of ["", "/prices", "/services", `/services/${slug}`]) {
      await expectOnSite(page, `/${locale}${path}`, shown)
    }
  }
  const html = await (await page.request.get(`/ru/services/${slug}`)).text()
  expect(html).toMatch(new RegExp(`<meta name="description" content="[^"]*${shown}`))
})

test("услугу можно добавить и скрыть", async ({ page }) => {
  test.slow()
  const slug = `test-${uniqueNumber()}`
  const title = `Услуга ${slug}`

  await signIn(page)
  await page.goto("/admin/services")
  await page.getByRole("link", { name: text.add }).click()
  await page.getByLabel(text.slug).fill("caries")
  await fillBoth(page, text.services.title, title)
  await fillBoth(page, text.services.short, "Коротко")
  await fillBoth(page, text.services.duration, "1 час")
  await fillBoth(page, text.services.about, "Подробно")
  const steps = page.getByRole("group", { name: text.services.steps })
  await steps.getByRole("button", { name: text.add }).click()
  await fillBoth(steps, text.services.stepTitle, "Шаг")
  await fillBoth(steps, text.services.stepText, "Делаем")

  // Чужую услугу затереть нельзя.
  await save(page)
  await expect(page.getByText(text.results.taken)).toBeVisible()
  await page.getByLabel(text.slug).fill(slug)
  await save(page)
  await expect(page).toHaveURL("/admin/services")

  // Без цен и вопросов страница тоже должна открываться.
  await expectOnSite(page, "/ru/services", title)
  await expectOnSite(page, `/ru/services/${slug}`, title)
  await expectOnSite(page, `/kk/services/${slug}`, `${title} kk`)
  await expectOnSite(page, "/sitemap.xml", `/kk/services/${slug}`)
  const response = await page.request.get(`/ru/services/${slug}`)
  expect(response.status()).toBe(200)
  expect(await response.text()).toContain(`rel="canonical" href="http://localhost:3000/ru/services/${slug}"`)

  await page.getByRole("link", { name: title }).click()
  await page.getByLabel(text.hidden).check()
  await save(page)
  await expect(page.getByText(text.results.saved)).toBeVisible()
  await expect.poll(async () => (await page.request.get(`/ru/services/${slug}`)).status(), { timeout: 15_000 }).toBe(404)
  await expect.poll(async () => (await page.request.get("/sitemap.xml")).text(), { timeout: 15_000 }).not.toContain(slug)
})

test("фото врача уменьшается и загружается", async ({ page }) => {
  const slug = `test-${uniqueNumber()}`
  await signIn(page)
  await page.goto("/admin/doctors/new")
  await page.getByLabel(text.slug).fill(slug)
  await fillBoth(page, text.doctors.name, slug)
  await fillBoth(page, text.doctors.role, "Врач")
  await fillBoth(page, text.doctors.about, "О враче")
  // Врач скрыт: сервер картинок не ходит на адрес поддельной базы, и на сайте было бы битое фото.
  await page.getByLabel(text.hidden).check()

  // Рисуем большую картинку PNG прямо в браузере.
  const png = await page.evaluate(() => {
    const canvas = document.createElement("canvas")
    canvas.width = 3000
    canvas.height = 4000
    canvas.getContext("2d")?.fillRect(0, 0, 1500, 4000)
    return canvas.toDataURL("image/png").split(",")[1]
  })
  // Придерживаем загрузку, чтобы проверить: в это время форму сохранить нельзя.
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route("**/admin/doctors/new", async (route) => {
    await held
    await route.continue()
  })
  const uploaded = page.waitForResponse((response) => response.request().method() === "POST")
  await page.getByLabel(text.photo).setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  })
  await expect(page.getByText(text.photoUploading)).toBeVisible()
  await expect(page.getByRole("button", { name: text.save, exact: true })).toBeDisabled()
  release()
  const photo = (await (await uploaded).text()).match(/[0-9a-f-]{36}\.jpg/)?.[0] ?? "нет фото"
  await expect(page.locator(`img[src*="${photo}"]`)).toBeVisible()
  await save(page)
  await expect(page).toHaveURL("/admin/doctors")

  const writes = await contentWrites(page)
  const upload = writes.find(({ path }) => path?.endsWith(photo))
  expect(upload?.size).toBeGreaterThan(0)
  expect(upload?.size).toBeLessThan(900_000)
  expect(writes.find(({ body }) => body?.slug === slug)?.body).toMatchObject({ photo, hidden: true })
  expect((await page.request.get(`/ru/doctors/${slug}`)).status()).toBe(404)
})

test("файл, который не является картинкой, не загружается", async ({ page }) => {
  await signIn(page)
  await page.goto("/admin/doctors/new")
  // Повторяем: сразу после открытия страница может ещё не реагировать на выбор файла.
  await expect(async () => {
    await page.getByLabel(text.photo).setInputFiles({
      name: "photo.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("<script>alert(1)</script>"),
    })
    await expect(page.getByText(text.photoFailed)).toBeVisible({ timeout: 2000 })
  }).toPass()
  expect((await contentWrites(page)).filter(({ size }) => size !== undefined && size < 100)).toEqual([])
})

test("отзыв можно добавить и удалить", async ({ page }) => {
  const name = `Пациент ${uniqueNumber()}`
  await signIn(page)
  await page.goto("/admin/reviews/new")
  await page.getByLabel(text.reviews.name).fill(name)
  await page.getByLabel(text.reviews.date).fill("2026-01-15")
  await fillBoth(page, text.reviews.text, "Спасибо")
  await save(page)
  await expect(page).toHaveURL("/admin/reviews")
  await expectOnSite(page, "/ru/reviews", name)

  // Форма добавления после сохранения снова пустая.
  await page.getByRole("link", { name: text.add }).click()
  await expect(page.getByLabel(text.reviews.name)).toHaveValue("")
  await page.goto("/admin/reviews")

  await page.getByRole("link", { name }).click()
  page.once("dialog", (dialog) => dialog.dismiss())
  await page.getByRole("button", { name: text.reviews.delete }).click()
  await expect(page.getByLabel(text.reviews.name)).toHaveValue(name)
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByRole("button", { name: text.reviews.delete }).click()
  await expect(page).toHaveURL("/admin/reviews")
  await expect.poll(async () => (await page.request.get("/ru/reviews")).text(), { timeout: 15_000 }).not.toContain(name)
})

test("в форме виден один язык, выбор сохраняется", async ({ page }) => {
  await signIn(page)
  await page.goto("/admin/doctors/aigerim-nurlanova")
  const field = (language: "ru" | "kk") => languageField(page, text.doctors.name, language)
  await expect(field("ru")).toBeVisible()
  await expect(field("kk")).toBeHidden()

  await chooseLanguage(page, "kk")
  await expect(field("kk")).toBeVisible()
  await expect(field("ru")).toBeHidden()
  await page.reload()
  await expect(field("kk")).toBeVisible()
  await expect(field("ru")).toBeHidden()

  // Пустое поле на скрытом языке: форма не сохраняется и сама открывает этот язык.
  await field("kk").fill("")
  await chooseLanguage(page, "ru")
  await save(page)
  await expect(field("kk")).toBeVisible()
  await expect(field("kk")).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test("контакты клиники сохраняются", async ({ page }) => {
  const address = `ул. Новая, ${uniqueNumber()}`
  await signIn(page)
  await page.goto("/admin/clinic")
  await languageField(page, text.clinic.address, "ru").fill(address)
  await save(page)
  await expect(page.getByText(text.results.saved)).toBeVisible()

  // Оба проекта меняют одно поле, поэтому проверяем запрос к базе, а не страницу.
  const saved = (await contentWrites(page)).find(
    ({ table, body }) => table === "clinic" && (body?.address as { ru: string }).ru === address
  )
  expect(saved?.body).toMatchObject({ phone: "+77781370787", latitude: 51.1283 })
  expect(await (await page.request.get("/ru/contacts")).text()).toContain(messages.ru.pages.contacts.title)
})

test("сохранить контент в обход страницы нельзя", async ({ page, browser }) => {
  const name = `Взлом ${uniqueNumber()}`
  await signIn(page)
  await page.goto("/admin/reviews/new")
  await page.getByLabel(text.reviews.name).fill(name)
  await page.getByLabel(text.reviews.date).fill("2020-01-15")
  await fillBoth(page, text.reviews.text, "Текст")
  const sent = page.waitForRequest((request) => request.method() === "POST")
  await save(page)
  const original = await sent
  await expect(page).toHaveURL("/admin/reviews")

  const headers = {
    "next-action": original.headers()["next-action"],
    "content-type": "text/plain;charset=UTF-8",
    origin: siteUrl,
  }
  const forged = (value: string) => (original.postData() ?? "").replace(name, value)
  for (const [email, method] of [
    [null, ""],
    [patientEmail, "password"],
    [adminEmail, "otp"],
  ] as const) {
    const context = await browser.newContext()
    if (email) await forgeSession(context, email, method)
    for (const path of ["/admin/reviews/new", "/admin/login", "/ru"]) {
      await context.request.post(siteUrl + path, { headers, data: forged(`${name} чужой`) })
    }
    await context.close()
  }
  // Тот же запрос с правильным входом проходит: значит, отказ выше дала именно проверка роли.
  await page.request.post(`${siteUrl}/admin/reviews/new`, { headers, data: forged(`${name} контроль`) })

  const names = (await contentWrites(page)).map(({ body }) => body?.name)
  expect(names).toContain(`${name} контроль`)
  expect(names).not.toContain(`${name} чужой`)
})
