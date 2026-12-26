import { type Browser, expect, type Page, test } from "@playwright/test"

import { adminPages, calendarText, contentText, scheduleText } from "@/content/admin"
import { addDays, toClinicTime } from "@/lib/calendar"
import { formatDay } from "@/lib/format"

import seed from "../supabase/seed/content.json"

import { forgeSession, openMenu, signIn, siteUrl } from "./admin-helpers"
import { messages, openBookingForm, pickOption, randomDigits } from "./helpers"
import { adminEmail, mockUrl, patientEmail } from "./mocks/config.mjs"

const t = messages.ru.booking
const titleOf = (slug: string) => seed.services.find((item) => item.slug === slug)?.title.ru ?? ""

// Тесты идут одновременно на общей базе, поэтому у каждого свой день.
const dayFor = (index: number, isMobile: boolean) =>
  addDays(toClinicTime(new Date()).date, 3 + index * 2 + (isMobile ? 1 : 0))

const chooseService = async (page: Page, slug: string) => {
  await page.getByRole("dialog").getByLabel(t.serviceRequired, { exact: true }).click()
  await pickOption(page, titleOf(slug))
}
const chooseDay = async (page: Page, date: string) => {
  await page.getByRole("dialog").getByLabel(t.day, { exact: true }).click()
  // Safari пишет день недели с большой буквы, поэтому регистр не важен.
  await pickOption(page, new RegExp(`^${formatDay(date, "ru")}$`, "i"))
}
const dayTitle = (page: Page, date: string) => page.getByText(new RegExp(`^${formatDay(date, "ru")}$`, "i")).first()
const openForm = (page: Page) => page.getByRole("button", { name: calendarText.newTitle, exact: true }).click()
const grid = (page: Page) => page.getByRole("region", { name: calendarText.grid })
const block = (page: Page, name: string) => grid(page).getByRole("button", { name })
const fitsScreen = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
const doctorName = (slug: string) => seed.doctors.find((item) => item.slug === slug)?.name.ru ?? ""
const slot = (page: Page, time: string) => page.getByRole("dialog").getByText(time, { exact: true })

const fillPatient = async (page: Page, name = "Тест") => {
  const digits = randomDigits()
  const form = page.getByRole("dialog")
  await form.getByLabel(t.name, { exact: true }).fill(name)
  await form.getByLabel(t.phone, { exact: true }).pressSequentially(digits)
  await form.getByRole("checkbox").check()
  return digits
}
const submit = (page: Page) => page.getByRole("dialog").getByRole("button", { name: t.submit }).click()

const requests = async (page: Page) => (await page.request.get(`${mockUrl}/requests`)).json()

const openSlots = async (page: Page, isMobile: boolean, date: string) => {
  await openBookingForm(page, isMobile)
  await chooseService(page, "caries")
  await chooseDay(page, date)
}

test("пациент записывается на точное время", async ({ page, isMobile }) => {
  const date = dayFor(0, isMobile)
  await openBookingForm(page, isMobile)
  await submit(page)
  await expect(page.getByRole("dialog").getByText(t.errors.service, { exact: true }).last()).toBeVisible()

  await chooseService(page, "caries")
  await submit(page)
  await expect(page.getByRole("dialog").getByText(t.errors.slot)).toBeVisible()
  await chooseDay(page, date)
  // Обед и последний час: приём на 60 минут туда не помещается.
  await expect(slot(page, "12:30")).toHaveCount(0)
  await expect(slot(page, "17:30")).toHaveCount(0)
  await slot(page, "10:00").click()
  const digits = await fillPatient(page)
  await submit(page)
  await expect(page.getByText(t.slotSuccessTitle)).toBeVisible()

  const { bookings, messages: sent } = await requests(page)
  expect(bookings.find(({ phone }: { phone: string }) => phone === `+7${digits}`)).toMatchObject({
    doctor: "aigerim-nurlanova",
    service: "caries",
    starts_at: `${date}T05:00:00.000Z`,
    ends_at: `${date}T06:00:00.000Z`,
  })
  const { text } = sent.find((message: { text: string }) => message.text.includes(digits))
  expect(text).toContain(`${formatDay(date, "ru")}, 10:00`)
  expect(text).toContain("Айгерим")

  await openSlots(page, isMobile, date)
  await expect(slot(page, "11:00")).toBeVisible()
  await expect(slot(page, "10:00")).toHaveCount(0)
})

test("после выбора видно только выбранное время, его можно изменить", async ({ page, isMobile }) => {
  await openSlots(page, isMobile, dayFor(0, isMobile))
  const radios = page.getByRole("dialog").getByRole("group", { name: t.slot }).getByRole("radio")
  await slot(page, "09:30").click()
  await expect(radios).toHaveCount(1)
  await expect(radios).toBeChecked()

  await page.getByRole("dialog").getByRole("button", { name: t.slotChange }).click()
  await expect(slot(page, "14:00")).toBeVisible()
  await expect(radios.and(page.locator(":checked"))).toHaveCount(0)

  // С клавиатуры список остаётся открытым: стрелками можно дойти до любого времени.
  await radios.first().focus()
  await page.keyboard.press("ArrowDown")
  await page.keyboard.press("ArrowDown")
  await expect(radios.nth(2)).toBeChecked()
  await expect(slot(page, "14:00")).toBeVisible()
})

const secondPage = async (browser: Browser, isMobile: boolean, viewport: { width: number; height: number } | null) =>
  (await browser.newContext({ baseURL: siteUrl, locale: "ru-RU", viewport: viewport ?? undefined, isMobile })).newPage()

test("двое выбрали одно время: записан только один", async ({ page, browser, isMobile, viewport }) => {
  const date = dayFor(1, isMobile)
  const other = await secondPage(browser, isMobile, viewport)
  for (const visitor of [page, other]) {
    await openSlots(visitor, isMobile, date)
    await slot(visitor, "15:00").click()
    await fillPatient(visitor)
  }
  await Promise.all([submit(page), submit(other)])

  const success = (visitor: Page) => visitor.getByText(t.slotSuccessTitle)
  const busy = (visitor: Page) => visitor.getByRole("alert").filter({ hasText: "только что заняли" })
  for (const visitor of [page, other]) await expect(success(visitor).or(busy(visitor))).toBeVisible()
  const winners = await Promise.all([page, other].map((visitor) => success(visitor).isVisible()))
  expect(winners.filter(Boolean)).toHaveLength(1)

  // Второй видит обновлённое время, а имя и телефон вводить заново не нужно.
  const loser = winners[0] ? other : page
  await expect(loser.getByLabel(t.name, { exact: true })).toHaveValue("Тест")
  await chooseDay(loser, date)
  await expect(slot(loser, "15:00")).toHaveCount(0)
  await slot(loser, "16:00").click()
  await submit(loser)
  await expect(success(loser)).toBeVisible()
  await other.context().close()
})

test("ручная запись занимает время, отмена освобождает", async ({ page, isMobile }) => {
  const date = dayFor(2, isMobile)
  const name = `Пациент ${randomDigits()}`
  await signIn(page)
  await openMenu(page)
  await page.getByRole("link", { name: adminPages.calendar }).click()
  await page.getByLabel(calendarText.date, { exact: true }).fill(date)
  await expect(dayTitle(page, date)).toBeVisible()

  // Нажали на пустую клетку: врач, день и время уже заполнены и остаются после выбора услуги.
  const cell = (time: string) =>
    grid(page).getByRole("button", { name: `${calendarText.newTitle}: ${doctorName("aigerim-nurlanova")}, ${time}` })
  await cell("11:00").click()
  const form = page.getByRole("form", { name: calendarText.newTitle })
  await expect(form.getByLabel(calendarText.doctor)).toHaveValue("aigerim-nurlanova")
  await expect(form.getByLabel(calendarText.date)).toHaveValue(date)
  await expect(form.getByLabel(calendarText.time)).toHaveValue("11:00")
  await form.getByLabel(calendarText.name).fill(name)
  await form.getByLabel(calendarText.phone).fill("8 701 000 00 00")
  await form.getByLabel(calendarText.service).selectOption("caries")
  await expect(form.getByLabel(calendarText.minutes)).toHaveValue("60")
  await expect(form.getByLabel(calendarText.time)).toHaveValue("11:00")
  await form.getByRole("button", { name: contentText.save }).click()
  await expect(form).toHaveCount(0)
  await expect(page.getByRole("status").filter({ hasText: name })).toBeVisible()
  await expect(block(page, name)).toBeVisible()
  // Час приёма занимает две клетки по 40 пикселей.
  expect((await block(page, name).boundingBox())?.height).toBeCloseTo(78, 0)

  // Поверх этой записи вторую сделать нельзя.
  await openForm(page)
  await form.getByLabel(calendarText.doctor).selectOption("aigerim-nurlanova")
  await form.getByLabel(calendarText.name).fill("Другой пациент")
  await form.getByLabel(calendarText.phone).fill("8 701 000 00 01")
  await expect(form.getByLabel(calendarText.time).getByRole("option", { name: "10:00" })).toHaveCount(1)
  await expect(form.getByLabel(calendarText.time).getByRole("option", { name: "11:00" })).toHaveCount(0)
  await form.getByLabel(calendarText.time).selectOption(calendarText.otherTime)
  await form.getByLabel(calendarText.exactTime).fill("11:15")
  await form.getByRole("button", { name: contentText.save }).click()
  await expect(form.getByText(calendarText.results.taken)).toBeVisible()

  await openSlots(page, isMobile, date)
  await expect(slot(page, "10:00")).toBeVisible()
  await expect(slot(page, "11:00")).toHaveCount(0)

  await page.goto("/admin/calendar")
  await page.getByRole("button", { name: calendarText.views.week }).click()
  await page.getByLabel(calendarText.date, { exact: true }).fill(date)
  await block(page, name).click()
  const details = page.getByRole("dialog")
  await expect(details).toContainText("11:00–12:00")
  await expect(details).toContainText(titleOf("caries"))
  expect(await fitsScreen(page)).toBe(true)
  page.once("dialog", (dialog) => dialog.accept())
  await details.getByRole("button", { name: calendarText.cancel }).click()
  await expect(details).toHaveCount(0)
  await expect(block(page, name)).toHaveCount(0)

  await openSlots(page, isMobile, date)
  await expect(slot(page, "11:00")).toBeVisible()
})

test("запись к другому врачу на другой день не убирает прежнюю с экрана", async ({ page, isMobile }) => {
  const [first, second] = [dayFor(4, isMobile), dayFor(5, isMobile)]
  const [nameA, nameB] = [`Первый ${randomDigits()}`, `Второй ${randomDigits()}`]
  await signIn(page)
  await page.goto("/admin/calendar")
  await page.getByLabel(calendarText.date, { exact: true }).fill(first)
  await expect(dayTitle(page, first)).toBeVisible()
  const form = page.getByRole("form", { name: calendarText.newTitle })
  const add = async (name: string, doctor: string, date: string, gender: string) => {
    await openForm(page)
    await form.getByLabel(calendarText.name).fill(name)
    await form.getByLabel(calendarText.phone).fill("8 701 000 00 00")
    await form.getByLabel(calendarText.gender).selectOption(gender)
    await form.getByLabel(calendarText.doctor).selectOption(doctor)
    await form.getByLabel(calendarText.date).fill(date)
    await form.getByLabel(calendarText.time).selectOption("10:00")
    await form.getByRole("button", { name: contentText.save }).click()
    await expect(form).toHaveCount(0)
  }
  const upcoming = page.getByRole("region", { name: calendarText.upcoming })
  const row = (name: string) => upcoming.getByRole("listitem").filter({ hasText: name })
  // Остальные тесты пишут в ту же базу, поэтому нужной строки может не быть среди первых десяти.
  const expectRow = async (name: string) => {
    const more = upcoming.getByRole("button", { name: calendarText.more })
    while ((await row(name).count()) === 0 && (await more.isVisible())) await more.click()
    await expect(row(name)).toBeVisible()
  }

  await add(nameA, "aigerim-nurlanova", first, "m")
  await expect(block(page, nameA)).toBeVisible()
  await add(nameB, "elena-kim", second, "f")
  await expect(page.getByRole("status").filter({ hasText: nameB })).toBeVisible()
  // Открытый день не сменился, а в списке под сеткой видны обе записи.
  await expect(block(page, nameA)).toBeVisible()
  await expectRow(nameA)
  await expectRow(nameB)
  expect(await fitsScreen(page)).toBe(true)

  // Переход к одной записи не убирает из списка другую, даже если выбран другой врач.
  await page.getByLabel(calendarText.doctor, { exact: true }).selectOption("elena-kim")
  await expect(block(page, nameA)).toHaveCount(0)
  await page.getByLabel(calendarText.doctor, { exact: true }).selectOption("")
  for (const name of [nameB, nameA, nameB]) {
    await row(name).getByRole("button").click()
    await expect(block(page, name)).toBeInViewport()
    await expect(block(page, name)).toHaveClass(/ring-primary/)
    await expect(row(nameA)).toBeVisible()
    await expect(row(nameB)).toBeVisible()
  }
  await block(page, nameB).click()
  const details = page.getByRole("dialog")
  await expect(details).toContainText("Пол: женский")
  await expect(details).toContainText(calendarText.createdAt)
  page.once("dialog", (dialog) => dialog.accept())
  await details.getByRole("button", { name: calendarText.cancel }).click()
  await expect(row(nameB)).toHaveCount(0)
  await expect(row(nameA)).toBeVisible()
})

test("рабочие часы и отпуск врача меняют форму записи", async ({ page, isMobile }) => {
  // Телефон и компьютер проверяются одновременно, поэтому меняют разных врачей.
  const [doctor, service] = isMobile ? ["marat-abenov", "kids"] : ["daniyar-seitkali", "implants"]
  const today = toClinicTime(new Date()).date
  await signIn(page)
  await openMenu(page)
  await page.getByRole("link", { name: adminPages.schedule }).click()
  await page.getByLabel(scheduleText.doctor, { exact: true }).selectOption(doctor)
  const hours = page.getByRole("form", { name: scheduleText.hours })
  for (const label of await hours.getByLabel(scheduleText.closes).all()) await label.fill("08:00")
  await hours.getByRole("button", { name: contentText.save }).click()
  await expect(hours.getByText(scheduleText.results.invalid)).toBeVisible()
  for (const label of await hours.getByLabel(scheduleText.closes).all()) await label.fill("15:00")
  await hours.getByRole("button", { name: contentText.save }).click()
  await expect(hours.getByText(scheduleText.results.saved)).toBeVisible()

  await openBookingForm(page, isMobile)
  await chooseService(page, service)
  await chooseDay(page, dayFor(0, isMobile))
  await expect(slot(page, "14:00")).toBeVisible()
  await expect(slot(page, "15:00")).toHaveCount(0)

  await page.goto("/admin/schedule")
  const vacation = page.getByRole("form", { name: scheduleText.daysOff })
  await vacation.getByLabel(scheduleText.who).selectOption(doctor)
  await vacation.getByLabel(scheduleText.starts).fill(today)
  await vacation.getByLabel(scheduleText.ends).fill(addDays(today, 40))
  await vacation.getByRole("button", { name: contentText.save }).click()
  const name = seed.doctors.find(({ slug }) => slug === doctor)?.name.ru ?? ""
  const row = page.getByRole("list", { name: scheduleText.daysOffList }).getByRole("listitem").filter({ hasText: name })
  await expect(row).toBeVisible()

  await openBookingForm(page, isMobile)
  await chooseService(page, service)
  await expect(page.getByText(t.slotsEmpty)).toBeVisible()

  await page.goto("/admin/schedule")
  await row.getByRole("button", { name: contentText.remove }).click()
  await expect(row).toHaveCount(0)
})

test("записать пациента в обход админки нельзя", async ({ page, browser, isMobile }) => {
  const date = dayFor(3, isMobile)
  const name = `Проверка ${randomDigits()}`
  await signIn(page)
  await page.goto("/admin/calendar")
  await openForm(page)
  const form = page.getByRole("form", { name: calendarText.newTitle })
  await form.getByLabel(calendarText.name).fill(name)
  await form.getByLabel(calendarText.phone).fill("8 701 000 00 00")
  await form.getByLabel(calendarText.date).fill(date)
  await form.getByLabel(calendarText.time).selectOption("09:00")
  const sent = page.waitForRequest((request) => (request.postData() ?? "").includes(name))
  await form.getByRole("button", { name: contentText.save }).click()
  const original = await sent
  await expect(form).toHaveCount(0)

  const headers = {
    "next-action": original.headers()["next-action"],
    "content-type": "text/plain;charset=UTF-8",
    origin: siteUrl,
  }
  const forged = (who: string, time: string) =>
    (original.postData() ?? "").replace(name, who).replace('"09:00"', `"${time}"`)
  for (const [email, method] of [
    [null, ""],
    [patientEmail, "password"],
    [adminEmail, "otp"],
  ] as const) {
    const context = await browser.newContext()
    if (email) await forgeSession(context, email, method)
    for (const path of ["/admin/calendar", "/ru"]) {
      await context.request.post(siteUrl + path, { headers, data: forged(`${name} чужой`, "12:00") })
    }
    await context.close()
  }
  // Тот же запрос с правильным входом проходит: значит, отказ выше дала именно проверка роли.
  await page.request.post(`${siteUrl}/admin/calendar`, { headers, data: forged(`${name} контроль`, "16:00") })

  const names = (await requests(page)).appointments.map((item: { name: string }) => item.name)
  expect(names).toContain(`${name} контроль`)
  expect(names).not.toContain(`${name} чужой`)
})
