import { type BrowserContext, expect, type Page } from "@playwright/test"

import { adminText, bookingsText, loginText } from "@/content/admin"

import { makeSession } from "./mocks/auth.mjs"
import { adminCode, adminEmail, adminPassword, sitePort } from "./mocks/config.mjs"

export const siteUrl = `http://localhost:${sitePort}`

export const enterPassword = async (page: Page, email: string, password = adminPassword) => {
  await page.goto("/admin/login")
  await page.getByLabel(loginText.email).fill(email)
  await page.getByLabel(loginText.password).fill(password)
  await page.getByRole("button", { name: loginText.submit }).click()
}

export const enterCode = async (page: Page, code = adminCode) => {
  await page.getByLabel(loginText.code).fill(code)
  await page.getByRole("button", { name: loginText.codeSubmit }).click()
}

export const signIn = async (page: Page, email = adminEmail) => {
  await enterPassword(page, email)
  await enterCode(page)
  await expect(page.getByRole("heading", { name: bookingsText.title, exact: true })).toBeVisible()
}

// На телефоне разделы и выход спрятаны в выезжающее меню.
export const openMenu = async (page: Page) => {
  const button = page.getByRole("button", { name: adminText.openMenu })
  if (await button.isVisible()) await button.click()
}

// Cookie, которую злоумышленник мог бы собрать сам из настоящего токена Supabase.
const forgeCookie = (context: BrowserContext, name: string, path: string, session: object) =>
  context.addCookies([
    {
      name,
      value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}`,
      domain: "localhost",
      path,
    },
  ])

export const forgeSession = (context: BrowserContext, email: string, aal: string) =>
  forgeCookie(context, "dentcare-admin", "/admin", makeSession(email, aal))

// Вход в кабинет без письма. method: otp - код из письма, password - аккаунт с паролем в обход сайта.
export const forgePatient = (context: BrowserContext, email: string, method = "otp") =>
  forgeCookie(context, "dentcare-patient", "/", makeSession(email, "aal1", 3600, method))
