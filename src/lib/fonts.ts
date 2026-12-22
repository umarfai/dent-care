import { Manrope } from "next/font/google"

// Общий шрифт сайта и админки.
export const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin", "cyrillic"],
  display: "swap",
})
