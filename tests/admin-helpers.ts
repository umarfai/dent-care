import { type BrowserContext, expect, type Page } from "@playwright/test"

import { bookingsText, loginText } from "@/content/admin"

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

// Cookie, которую злоумышленник мог бы собрать сам из настоящего токена Supabase.
export const forgeSession = (context: BrowserContext, email: string, aal: string) =>
  context.addCookies([
    {
      name: "dentcare-admin",
      value: `base64-${Buffer.from(JSON.stringify(makeSession(email, aal))).toString("base64url")}`,
      domain: "localhost",
      path: "/admin",
    },
  ])
