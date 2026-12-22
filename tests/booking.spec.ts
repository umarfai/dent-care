import { type APIRequestContext, expect, type Page, test } from "@playwright/test"

import { bookingTimes } from "@/content/booking"

import seed from "../supabase/seed/content.json"

import { messages, stubMap } from "./helpers"
import { failingName, hangingName, limitedIp, mockUrl, testChatId } from "./mocks/config.mjs"

const t = messages.ru.booking

type Requests = {
  bookings: Record<string, string | null>[]
  messages: { chat_id: string; text: string }[]
}

// Тесты идут одновременно, поэтому у каждой заявки свой номер: по нему её и находим.
const randomDigits = () => `701${Math.floor(Math.random() * 1e7).toString().padStart(7, "0")}`

const findRequests = async (request: APIRequestContext, digits: string) => {
  const all: Requests = await (await request.get(`${mockUrl}/requests`)).json()
  return {
    bookings: all.bookings.filter((booking) => booking.phone === `+7${digits}`),
    messages: all.messages.filter((message) => message.text.includes(`+7${digits}`)),
  }
}

const openForm = async (page: Page, isMobile: boolean) => {
  await stubMap(page)
  await page.goto("/ru/prices")
  // На телефоне кнопка в нижней панели, на компьютере - в шапке.
  const area = isMobile ? page.locator("div.fixed.bottom-0") : page.getByRole("banner")
  await area.getByRole("link", { name: messages.ru.common.book, exact: true }).click()
  const form = page.getByRole("dialog", { name: t.title })
  await expect(form.getByRole("button", { name: t.submit })).toBeVisible()
  return form
}

type Form = Awaited<ReturnType<typeof openForm>>

const fillRequired = async (form: Form, name: string, digits: string) => {
  await form.getByLabel(t.name, { exact: true }).fill(name)
  await form.getByLabel(t.phone, { exact: true }).pressSequentially(digits)
  await form.getByRole("checkbox").check()
}

const submit = (form: Form) => form.getByRole("button", { name: t.submit }).click()

test("пустая форма показывает ошибки", async ({ page, isMobile }) => {
  const form = await openForm(page, isMobile)
  await submit(form)

  await expect(form.getByText(t.errors.name)).toBeVisible()
  await expect(form.getByText(t.errors.phone)).toBeVisible()
  await expect(form.getByText(t.errors.consent)).toBeVisible()
  await expect(form.getByLabel(t.name, { exact: true })).toBeFocused()
})

test("неполный номер не принимается", async ({ page, isMobile }) => {
  const form = await openForm(page, isMobile)
  await fillRequired(form, "Тест", "70112")
  await submit(form)

  await expect(form.getByText(t.errors.phone)).toBeVisible()
  await expect(form.getByText(t.errors.name)).toBeHidden()
})

test("заявка сохраняется в базе и уходит в Telegram", async ({ page, isMobile, request }) => {
  const digits = randomDigits()
  const [service] = seed.services
  const [time] = bookingTimes
  const form = await openForm(page, isMobile)

  await fillRequired(form, "Тест <b>", digits)
  await form.getByLabel(t.service).click()
  await page.getByRole("option", { name: service.title.ru, exact: true }).click()
  await form.getByLabel(t.time).click()
  await page.getByRole("option", { name: time.label.ru, exact: true }).click()
  await submit(form)

  await expect(form.getByText(t.successTitle)).toBeVisible()

  const sent = await findRequests(request, digits)
  expect(sent.bookings).toHaveLength(1)
  expect(sent.bookings[0]).toMatchObject({
    name: "Тест <b>",
    service: service.slug,
    preferred_time: time.label.ru,
    locale: "ru",
  })
  expect(sent.messages).toHaveLength(1)
  expect(sent.messages[0].chat_id).toBe(testChatId)
  expect(sent.messages[0].text).toContain("Тест &lt;b&gt;")
  expect(sent.messages[0].text).toContain(service.title.ru)
})

test("если база не ответила, посетитель видит ошибку и телефон", async ({ page, isMobile, request }) => {
  const digits = randomDigits()
  const form = await openForm(page, isMobile)
  await fillRequired(form, failingName, digits)
  await submit(form)

  const alert = form.getByRole("alert")
  await expect(alert).toContainText("Не получилось отправить заявку")
  await expect(alert.getByRole("link")).toBeVisible()
  // Введённое не пропало, а ложного уведомления администратору нет.
  await expect(form.getByLabel(t.name, { exact: true })).toHaveValue(failingName)
  expect((await findRequests(request, digits)).messages).toHaveLength(0)
})

test("если база зависла, посетитель не ждёт бесконечно", async ({ page, isMobile }) => {
  const form = await openForm(page, isMobile)
  await fillRequired(form, hangingName, randomDigits())
  await submit(form)

  await expect(form.getByRole("alert")).toContainText("Не получилось отправить заявку", { timeout: 12_000 })
})

for (const [typed, shown] of [
  ["7017654321", "+7 (701) 765-43-21"],
  ["87017654321", "+7 (701) 765-43-21"],
  ["77017654321", "+7 (701) 765-43-21"],
  ["77781370787", "+7 (778) 137-07-87"],
  ["+77017654321", "+7 (701) 765-43-21"],
  ["70176543219", "+7 (701) 765-43-21"],
]) {
  test(`номер, набранный как ${typed}, распознаётся верно`, async ({ page, isMobile }) => {
    const form = await openForm(page, isMobile)
    const phone = form.getByLabel(t.phone, { exact: true })
    await phone.pressSequentially(typed)

    await expect(phone).toHaveValue(shown)
  })
}

test("номер другой страны не превращается в чужой +7", async ({ page, isMobile }) => {
  const form = await openForm(page, isMobile)
  await fillRequired(form, "Тест", "+996555123456")
  await submit(form)

  await expect(form.getByLabel(t.phone, { exact: true })).toHaveValue("+996555123456")
  await expect(form.getByText(t.errors.phone)).toBeVisible()
})

test("бот, заполнивший ловушку, не создаёт заявку", async ({ page, isMobile, request }) => {
  const digits = randomDigits()
  const form = await openForm(page, isMobile)
  await fillRequired(form, "Бот", digits)
  await form.locator("input[name=website]").fill("https://spam.example")
  await submit(form)

  await expect(form.getByText(t.successTitle)).toBeVisible()
  expect(await findRequests(request, digits)).toEqual({ bookings: [], messages: [] })
})

test.describe("лимит заявок", () => {
  test.use({ extraHTTPHeaders: { "x-forwarded-for": limitedIp } })

  test("слишком частые заявки отклоняются", async ({ page, isMobile, request }) => {
    const digits = randomDigits()
    const form = await openForm(page, isMobile)
    await fillRequired(form, "Тест", digits)
    await submit(form)

    await expect(form.getByRole("alert")).toContainText("Слишком много заявок")
    expect((await findRequests(request, digits)).bookings).toHaveLength(0)
  })
})
