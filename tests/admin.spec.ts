import { type BrowserContext, expect, type Page, type Request, test } from "@playwright/test"

import { bookingsText, loginText, statusLabels } from "@/content/admin"

import { collectErrors } from "./helpers"
import { makeSession } from "./mocks/auth.mjs"
import {
  adminCode,
  adminEmail,
  adminPassword,
  expiringAdminEmail,
  limitedIp,
  mockUrl,
  newAdminEmail,
  patientEmail,
  sitePort,
} from "./mocks/config.mjs"

const siteUrl = `http://localhost:${sitePort}`
const patientName = "Алия Тестова"

const enterPassword = async (page: Page, email: string, password = adminPassword) => {
  await page.goto("/admin/login")
  await page.getByLabel(loginText.email).fill(email)
  await page.getByLabel(loginText.password).fill(password)
  await page.getByRole("button", { name: loginText.submit }).click()
}

const enterCode = async (page: Page, code = adminCode) => {
  await page.getByLabel(loginText.code).fill(code)
  await page.getByRole("button", { name: loginText.codeSubmit }).click()
}

const signIn = async (page: Page, email = adminEmail) => {
  await enterPassword(page, email)
  await enterCode(page)
  await expect(page.getByRole("heading", { name: bookingsText.title, exact: true })).toBeVisible()
}

// Cookie, которую злоумышленник мог бы собрать сам из настоящего токена Supabase.
const forgeSession = (context: BrowserContext, email: string, aal: string) =>
  context.addCookies([
    {
      name: "dentcare-admin",
      value: `base64-${Buffer.from(JSON.stringify(makeSession(email, aal))).toString("base64url")}`,
      domain: "localhost",
      path: "/admin",
    },
  ])

const card = (page: Page, name: string) => page.getByRole("article", { name })

const savedNotes = async (page: Page): Promise<(string | null)[]> => {
  const { updates } = await (await page.request.get(`${mockUrl}/requests`)).json()
  return updates.map((update: { p_note: string | null }) => update.p_note)
}

const uniqueNote = () => `Заметка ${Math.random()}`

test("гость попадает на страницу входа", async ({ page }) => {
  const errors = collectErrors(page)
  await page.goto("/admin")

  await expect(page).toHaveURL("/admin/login")
  await expect(page.getByRole("heading", { name: loginText.title })).toBeVisible()
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/)
  expect(errors).toEqual([])
})

test("неверный пароль и обычный пользователь получают одинаковый отказ", async ({ page, context }) => {
  for (const [email, password] of [
    [adminEmail, "wrong"],
    [patientEmail, adminPassword],
  ]) {
    await enterPassword(page, email, password)
    await expect(page.getByRole("alert").filter({ hasText: loginText.errors.wrong })).toBeVisible()
    expect((await context.cookies(`${siteUrl}/admin`)).filter(({ name }) => name.startsWith("dentcare"))).toEqual([])
  }
})

for (const [who, email, aal] of [
  ["обычный пользователь", patientEmail, "aal2"],
  ["администратор без второго фактора", adminEmail, "aal1"],
]) {
  test(`${who} не видит заявки`, async ({ page, context }) => {
    await forgeSession(context, email, aal)
    // Ответ сервера целиком: данных не должно быть и в скрытой части страницы.
    const response = await context.request.get("/admin")
    expect(await response.text()).not.toContain(patientName)

    await page.goto("/admin")
    await expect(page).toHaveURL("/admin/login")
  })
}

test("вход с кодом, неверный код и выход", async ({ page, context }) => {
  const errors = collectErrors(page)
  await enterPassword(page, adminEmail)
  await enterCode(page, "000000")
  await expect(page.getByText(loginText.errors.wrongCode)).toBeVisible()
  await enterCode(page)
  await expect(card(page, patientName)).toBeVisible()

  const cookie = (await context.cookies(`${siteUrl}/admin`)).find(({ name }) => name.startsWith("dentcare"))
  expect(cookie).toMatchObject({ httpOnly: true, path: "/admin" })
  // На телефоне нет горизонтальной прокрутки.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.getByRole("button", { name: "Выйти" }).click()
  await expect(page).toHaveURL("/admin/login")
  await page.goto("/admin")
  await expect(page).toHaveURL("/admin/login")
  expect(errors).toEqual([])
})

test("при первом входе подключается второй фактор", async ({ page }) => {
  await enterPassword(page, newAdminEmail)
  await page.getByRole("button", { name: loginText.enrollStart }).click()

  const qrCode = page.getByRole("img", { name: loginText.qrAlt })
  await expect(qrCode).toBeVisible()
  // Картинка действительно загрузилась, её не закрыла политика безопасности.
  await expect.poll(() => qrCode.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await enterCode(page)
  await expect(card(page, patientName)).toBeVisible()
})

test("вход продлевается сам", async ({ page, context }) => {
  await signIn(page, expiringAdminEmail)
  const session = async () => (await context.cookies(`${siteUrl}/admin`)).map(({ value }) => value).join()
  const before = await session()
  await page.reload()

  await expect(card(page, patientName)).toBeVisible()
  expect(await session()).not.toBe(before)
})

test("поиск по телефону и фильтр по статусу", async ({ page }) => {
  await signIn(page)
  await page.getByLabel(bookingsText.phone).fill("8 701 111")
  await page.getByRole("button", { name: bookingsText.search }).click()
  await expect(card(page, "Болат Тестов")).toBeHidden()
  await expect(card(page, patientName)).toBeVisible()
  // Телефон пациента не должен попасть в адрес страницы.
  await expect(page).toHaveURL("/admin")

  await page.getByRole("button", { name: bookingsText.reset }).click()
  await expect(card(page, "Болат Тестов")).toBeVisible()

  await page.getByLabel(bookingsText.filterStatus, { exact: true }).click()
  await page.getByRole("option", { name: statusLabels.confirmed }).click()
  await page.getByRole("button", { name: bookingsText.search }).click()
  await expect(card(page, patientName)).toBeHidden()
  await expect(card(page, "Болат Тестов")).toBeVisible()
})

// Меняет заявку как администратор и возвращает запрос, который при этом ушёл на сервер.
const changeBooking = async (page: Page, note: string): Promise<Request> => {
  const booking = card(page, patientName)
  await booking.getByLabel(bookingsText.status).click()
  await page.getByRole("option", { name: statusLabels.done }).click()
  await booking.getByLabel(bookingsText.note).fill(note)
  const sent = page.waitForRequest((request) => request.method() === "POST" && Boolean(request.headers()["next-action"]))
  await booking.getByRole("button", { name: bookingsText.save }).click()
  await expect(booking.getByText(bookingsText.saved)).toBeVisible()
  return sent
}

test("статус и заметка сохраняются", async ({ page }) => {
  const note = uniqueNote()
  await signIn(page)
  await changeBooking(page, note)

  await expect(card(page, patientName).getByText(statusLabels.done).first()).toBeVisible()
  const { updates } = await (await page.request.get(`${mockUrl}/requests`)).json()
  expect(updates).toContainEqual({ p_id: "00000000-0000-4000-8000-000000000001", p_status: "done", p_note: note })
})

test("действия админки нельзя вызвать в обход страницы", async ({ page, browser }) => {
  const note = uniqueNote()
  await signIn(page)
  const original = await changeBooking(page, note)
  const action = original.headers()["next-action"]
  const body = original.postData() ?? ""
  expect(body).toContain(note)

  for (const [email, aal] of [
    [null, ""],
    [patientEmail, "aal2"],
    [adminEmail, "aal1"],
  ] as const) {
    const context = await browser.newContext()
    if (email) await forgeSession(context, email, aal)
    for (const path of ["/admin", "/admin/login", "/ru"]) {
      const response = await context.request.post(siteUrl + path, {
        headers: { "next-action": action, "content-type": "text/plain;charset=UTF-8", origin: siteUrl },
        data: body.replace(note, `${note} взлом`),
      })
      expect(await response.text()).not.toContain(`${note} взлом`)
    }
    await context.close()
  }
  expect(await savedNotes(page)).toContain(note)
  expect(await savedNotes(page)).not.toContain(`${note} взлом`)

  // Тот же запрос с правильным входом проходит: значит, отказ выше дала именно проверка роли.
  const control = await page.request.post(`${siteUrl}/admin`, {
    headers: { "next-action": action, "content-type": "text/plain;charset=UTF-8", origin: siteUrl },
    data: body.replace(note, `${note} контроль`),
  })
  expect(control.ok()).toBe(true)
  expect(await savedNotes(page)).toContain(`${note} контроль`)
})

test.describe("подбор пароля", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": limitedIp } })

  test("слишком частые попытки входа отклоняются", async ({ page }) => {
    await enterPassword(page, adminEmail)
    await expect(page.getByText(loginText.errors.limited)).toBeVisible()
  })
})
