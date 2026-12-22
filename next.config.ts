import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { allowIndexing } from "./src/lib/site";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const isDev = process.env.NODE_ENV === "development"

// Откуда страница может загружать содержимое. Новый внешний сервис (карта, аналитика) нужно добавить сюда.
// 'unsafe-inline' нужен встроенным скриптам Next.js: страницы собираются заранее, одноразовый код (nonce) в них не вставить.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-src https://www.openstreetmap.org",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ")

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  // robots.txt при этом сайт не закрывает: иначе поисковик не откроет страницу и не увидит запрет.
  ...(allowIndexing ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
]

const nextConfig: NextConfig = {
  poweredByHeader: false,
  headers: async () => [
    { source: "/(.*)", headers: securityHeaders },
    // Админка и кабинет закрыты от поисковиков всегда, даже когда сайт открыт для них.
    { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    { source: "/:locale(ru|kk)/cabinet", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
  ],
  // Фото отдаются в лёгком формате: AVIF, а если браузер его не знает - WebP.
  images: {
    formats: ["image/avif", "image/webp"],
    // Фото, загруженные в админке. Браузер берёт их с адреса самого сайта, а не из Supabase.
    remotePatterns: process.env.SUPABASE_URL
      ? [new URL(`${process.env.SUPABASE_URL}/storage/v1/object/public/content/**`)]
      : [],
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
