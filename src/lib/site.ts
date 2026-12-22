// Адрес сайта для поисковиков и соцсетей. Свой домен задаётся в SITE_URL,
// без него на Vercel берётся адрес проекта, а локально - localhost.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL

export const siteUrl = (
  process.env.SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")
).replace(/\/+$/, "")

// Можно ли поисковикам показывать сайт. Пока на нём заглушки - нельзя.
// Перед запуском (задача 15) поменять на true.
export const allowIndexing = false
