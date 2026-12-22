import { createNavigation } from "next-intl/navigation"

import { routing } from "./routing"

// Link, usePathname и т.д. с учётом языка: <Link href="/services"> ведёт на /ru/services или /kk/services.
export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing)
