import type { Metadata } from "next"

import { adminText } from "@/content/admin"
import { clinicName } from "@/content/clinic"
import { manrope } from "@/lib/fonts"

import "../globals.css"

export const metadata: Metadata = {
  title: `${adminText.title} — ${clinicName}`,
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="ru" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full bg-surface">{children}</body>
    </html>
  )
}
