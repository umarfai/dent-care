# Технологии и структура

## Стек
Next.js (App Router), TypeScript strict, Tailwind CSS, shadcn/ui, Framer Motion, Zod, react-hook-form, next-intl (языки), Supabase (база данных), Playwright.

## Структура
```
src/
  app/[locale]/          страницы
  app/[locale]/services/[slug]/
  app/[locale]/doctors/[slug]/
  components/ui/         shadcn
  components/sections/   блоки главной (Hero, Services, Doctors...)
  components/layout/     Header, Footer, MobileBar
  content/               services.ts, doctors.ts, prices.ts, reviews.ts, faq.ts, clinic.ts
  lib/                   supabase.ts, bookings.ts, telegram.ts, validation.ts
  messages/              ru.json, kk.json
supabase/migrations/     SQL-миграции
tests/                   Playwright
```

## Правила
- Серверные компоненты по умолчанию, "use client" — только где нужна интерактивность.
- Изображения только через next/image.
- Данные из src/content/ — позже можно заменить на CMS без переделки компонентов.
