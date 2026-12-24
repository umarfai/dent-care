import { expect, type Page, test } from "@playwright/test"

import { addDays, toClinicTime } from "@/lib/calendar"
import { formatDay } from "@/lib/format"

import seed from "../supabase/seed/content.json"

import { forgePatient, siteUrl } from "./admin-helpers"
import { collectErrors, messages, openBookingForm, openMenuOnMobile, pickOption, randomDigits } from "./helpers"
import { emailCode, limitedEmail, mockUrl } from "./mocks/config.mjs"

const t = messages.ru.cabinet
const form = messages.ru.booking

// Тесты идут одновременно: у каждого своя почта и свой день. Дни из slots.spec.ts не занимаем.
const newEmail = () => `cabinet-${randomDigits()}@example.com`
const dayFor = (index: number, isMobile: boolean) =>
  addDays(toClinicTime(new Date()).date, 14 + index * 2 + (isMobile ? 1 : 0))

const askCode = async (page: Page, email: string, consent = true) => {
  await page.getByLabel(t.login.email, { exact: true }).fill(email)
  if (consent) await page.getByRole("main").getByRole("checkbox").check()
  await page.getByRole("button", { name: t.login.send }).click()
}
const enterCode = async (page: Page, code: string) => {
  await page.getByLabel(t.login.code).fill(code)
  await page.getByRole("button", { name: t.login.enter, exact: true }).click()
}

const requests = async (page: Page) => (await page.request.get(`${mockUrl}/requests`)).json()
const appointment = async (page: Page, digits: string) =>
  (await requests(page)).appointments.find(({ phone }: { phone: string }) => phone === `+7${digits}`)

const chooseTime = async (page: Page, area: ReturnType<Page["getByRole"]>, date: string, time: string) => {
  await area.getByLabel(form.day, { exact: true }).click()
  await pickOption(page, new RegExp(`^${formatDay(date, "ru")}$`, "i"))
  await area.getByText(time, { exact: true }).click()
}

// Записывается на точное время через обычную форму сайта.
const book = async (page: Page, isMobile: boolean, date: string, time: string) => {
  const digits = randomDigits()
  const dialog = await openBookingForm(page, isMobile)
  await dialog.getByLabel(form.serviceRequired, { exact: true }).click()
  await pickOption(page, /кариес/i)
  await chooseTime(page, dialog, date, time)
  await dialog.getByLabel(form.name, { exact: true }).fill("Тест")
  await dialog.getByLabel(form.phone, { exact: true }).pressSequentially(digits)
  await dialog.getByRole("checkbox").check()
  await dialog.getByRole("button", { name: form.submit }).click()
  await expect(page.getByText(form.slotSuccessTitle)).toBeVisible()
  return digits
}

const upcoming = (page: Page) => page.getByRole("region", { name: t.upcoming }).getByRole("article")

test("вход по коду из письма и выход", async ({ page, isMobile, context }) => {
  const errors = collectErrors(page)
  const email = newEmail()
  await page.goto("/ru")
  const menu = await openMenuOnMobile(page, isMobile)
  await menu.getByRole("link", { name: messages.ru.nav.cabinet }).click()
  await expect(page).toHaveURL("/ru/cabinet")

  await askCode(page, "не почта", false)
  await expect(page.getByText(t.login.errors.email)).toBeVisible()
  await page.getByLabel(t.login.email, { exact: true }).fill(email)
  await page.getByRole("button", { name: t.login.send }).click()
  await expect(page.getByText(t.login.errors.consent)).toBeVisible()
  await askCode(page, email)
  await enterCode(page, "000000")
  await expect(page.getByText(t.login.errors.wrongCode)).toBeVisible()
  await enterCode(page, emailCode)

  await expect(page.getByText(email)).toBeVisible()
  await expect(page.getByText(t.upcomingEmpty)).toBeVisible()
  const cookie = (await context.cookies()).find(({ name }) => name.startsWith("dentcare-patient"))
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)

  await page.getByRole("button", { name: t.signOut }).click()
  await expect(page.getByLabel(t.login.email, { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel(t.login.email, { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test("кабинет на казахском, закрыт от поисковиков и не кешируется", async ({ page, context }) => {
  await forgePatient(context, newEmail())
  const response = await page.goto("/kk/cabinet")
  expect(response?.headers()["x-robots-tag"]).toContain("noindex")
  expect(response?.headers()["cache-control"]).toMatch(/no-store|private/)
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/)
  await expect(page.getByRole("heading", { name: messages.kk.cabinet.upcoming })).toBeVisible()

  // Chrome не знает казахских дат: названия месяцев должны быть наши.
  const { booking } = messages.kk
  await page.getByRole("main").getByRole("link", { name: messages.kk.common.book, exact: true }).click()
  const dialog = page.getByRole("dialog", { name: booking.title })
  await dialog.getByLabel(booking.serviceRequired, { exact: true }).click()
  await pickOption(page, seed.services.find(({ slug }) => slug === "caries")?.title.kk ?? "")
  await dialog.getByLabel(booking.day, { exact: true }).click()
  await expect(page.getByRole("option").first()).toHaveText(/^\d+ [а-яәғқңөұүһі]+, [а-я]{2}$/)
})

test("слишком частые письма на одну почту не отправляются", async ({ page }) => {
  await page.goto("/ru/cabinet")
  await askCode(page, limitedEmail)
  await expect(page.getByText(t.login.errors.limited)).toBeVisible()
})

test("пациент записывается, переносит и отменяет запись", async ({ page, context, isMobile }) => {
  const [date, nextDate] = [dayFor(0, isMobile), dayFor(1, isMobile)]
  await forgePatient(context, newEmail())
  const digits = await book(page, isMobile, date, "10:00")

  await page.goto("/ru/cabinet")
  const card = upcoming(page)
  await expect(card).toHaveCount(1)
  await expect(card).toContainText("10:00")
  await expect(card).toContainText(t.statuses.new)

  await card.getByRole("button", { name: t.move }).click()
  await chooseTime(page, card, nextDate, "11:00")
  await card.getByRole("button", { name: t.moveSave }).click()
  await expect(card).toContainText("11:00")
  await expect(card.getByRole("button", { name: t.moveSave })).toHaveCount(0)
  expect(await appointment(page, digits)).toMatchObject({
    starts_at: `${nextDate}T06:00:00.000Z`,
    ends_at: `${nextDate}T07:00:00.000Z`,
  })

  await card.getByRole("button", { name: t.cancel }).click()
  await card.getByRole("button", { name: t.cancelYes }).click()
  await expect(page.getByText(t.upcomingEmpty)).toBeVisible()
  await expect(page.getByRole("region", { name: t.past }).getByText(t.statuses.cancelled)).toBeVisible()

  const texts = (await requests(page)).messages
    .map(({ text }: { text: string }) => text)
    .filter((text: string) => text.includes(digits))
  expect(texts).toHaveLength(3)
  expect(texts[1]).toContain(`Стало: ${formatDay(nextDate, "ru")}, 11:00`)
  expect(texts[2]).toContain("отменил")
})

test("прошлые записи: видны три, остальные по кнопке, лишнюю можно удалить", async ({ page, context, isMobile }) => {
  test.slow()
  await forgePatient(context, newEmail())
  const day = dayFor(5, isMobile)
  for (const time of ["09:00", "11:00", "14:00", "16:00"]) {
    await book(page, isMobile, day, time)
    await page.goto("/ru/cabinet")
    await upcoming(page).getByRole("button", { name: t.cancel }).click()
    await upcoming(page).getByRole("button", { name: t.cancelYes }).click()
    await expect(page.getByText(t.upcomingEmpty)).toBeVisible()
  }

  const past = page.getByRole("region", { name: t.past })
  const cards = past.getByRole("article")
  const more = past.getByRole("button", { name: t.more.replace("{count}", "1") })
  await expect(cards).toHaveCount(3)
  await more.click()
  await expect(cards).toHaveCount(4)
  await past.getByRole("button", { name: t.less }).click()
  await expect(cards).toHaveCount(3)

  const first = cards.filter({ hasText: "16:00" })
  await first.getByRole("button", { name: t.hide }).click()
  await first.getByRole("button", { name: t.hideNo }).click()
  await expect(first).toHaveCount(1)
  await first.getByRole("button", { name: t.hide }).click()
  await first.getByRole("button", { name: t.hideYes }).click()
  await expect(first).toHaveCount(0)
  await expect(cards).toHaveCount(3)
  await expect(more).toHaveCount(0)
  await page.reload()
  await expect(cards).toHaveCount(3)
  await expect(first).toHaveCount(0)
})

test("запись гостя в кабинете не появляется, даже с тем же телефоном", async ({ page, context, isMobile }) => {
  const digits = await book(page, isMobile, dayFor(2, isMobile), "09:00")
  expect((await appointment(page, digits)).patient_id).toBeUndefined()

  await forgePatient(context, newEmail())
  await page.goto("/ru/cabinet")
  await page.getByLabel(form.name, { exact: true }).fill("Тест")
  await page.getByLabel(form.phone, { exact: true }).pressSequentially(digits)
  await page.getByRole("button", { name: t.profile.save }).click()
  await expect(page.getByText(t.profile.saved)).toBeVisible()
  await expect(upcoming(page)).toHaveCount(0)

  // Профиль сохранился и подставляется в форму записи.
  await page.reload()
  await page.getByRole("main").getByRole("link", { name: messages.ru.common.book, exact: true }).click()
  const dialog = page.getByRole("dialog", { name: form.title })
  await expect(dialog.getByLabel(form.name, { exact: true })).toHaveValue("Тест")
  await expect(dialog.getByLabel(form.phone, { exact: true })).toHaveValue(/^\+7 \(701\)/)
})

test("пациент А не видит и не меняет записи пациента Б", async ({ page, context, browser, isMobile }) => {
  await forgePatient(context, newEmail())
  const digitsA = await book(page, isMobile, dayFor(3, isMobile), "10:00")
  const { id: idA } = await appointment(page, digitsA)

  const other = await browser.newContext({ baseURL: siteUrl })
  await forgePatient(other, newEmail())
  const digitsB = await book(await other.newPage(), isMobile, dayFor(3, isMobile), "15:00")
  const { id: idB } = await appointment(page, digitsB)
  await other.close()

  await page.goto("/ru/cabinet")
  await expect(upcoming(page)).toHaveCount(1)
  await expect(upcoming(page)).toContainText("10:00")
  expect(await page.content()).not.toContain(idB)

  // Берём настоящий запрос отмены и подставляем в него чужую запись.
  const sent = page.waitForRequest((request) => (request.postData() ?? "").includes(idA))
  await upcoming(page).getByRole("button", { name: t.cancel }).click()
  await page.route("**/ru/cabinet", (route) =>
    route.request().method() === "POST" ? route.abort() : route.continue()
  )
  await upcoming(page).getByRole("button", { name: t.cancelYes }).click()
  const original = await sent
  const headers = {
    "next-action": original.headers()["next-action"],
    "content-type": "text/plain;charset=UTF-8",
    origin: siteUrl,
  }
  const body = original.postData() ?? ""
  const post = (data: string) => page.request.post(`${siteUrl}/ru/cabinet`, { headers, data })

  await post(body.replace(idA, idB))
  expect((await appointment(page, digitsB)).status).toBe("new")
  // Без входа не отменить и свою.
  const guest = await browser.newContext()
  await guest.request.post(`${siteUrl}/ru/cabinet`, { headers, data: body })
  await guest.close()
  expect((await appointment(page, digitsA)).status).toBe("new")
  // Тот же запрос со своей записью проходит: значит, отказ выше дала именно проверка владельца.
  await post(body)
  expect((await appointment(page, digitsA)).status).toBe("cancelled")
})

test("вход в кабинет не открывает админку, а пароль не открывает кабинет", async ({ page, context }) => {
  await forgePatient(context, newEmail())
  await page.goto("/admin")
  await expect(page).toHaveURL("/admin/login")

  await forgePatient(context, newEmail(), "password")
  await page.goto("/ru/cabinet")
  await expect(page.getByLabel(t.login.email, { exact: true })).toBeVisible()
})

test("удаление аккаунта стирает записи и завершает вход", async ({ page, context, isMobile }) => {
  await forgePatient(context, newEmail())
  const digits = await book(page, isMobile, dayFor(4, isMobile), "10:00")
  const { patient_id: userId } = await appointment(page, digits)

  await page.goto("/ru/cabinet")
  await page.getByRole("button", { name: t.remove.start }).click()
  await page.getByRole("button", { name: t.remove.confirm }).click()
  await expect(page.getByLabel(t.login.email, { exact: true })).toBeVisible()

  const { deletedUsers, messages: sent } = await requests(page)
  expect(deletedUsers).toContain(userId)
  expect(await appointment(page, digits)).toBeUndefined()
  expect(sent.some(({ text }: { text: string }) => text.includes(digits) && text.includes("удалил аккаунт"))).toBe(true)
  expect((await context.cookies()).filter(({ name }) => name.startsWith("dentcare-patient"))).toEqual([])
})
