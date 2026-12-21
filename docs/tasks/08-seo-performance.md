# Задача 08. SEO и скорость

## Промпт для нового чата
```
Прочитай CLAUDE.md и docs/tasks/08-seo-performance.md. Выполни только эту задачу.
```

Спецификация: docs/spec/seo-performance.md

## Что сделать
1. generateMetadata на всех страницах, Open Graph.
2. JSON-LD: Dentist, FAQPage.
3. sitemap.ts, robots.ts, hreflang.
4. Оптимизация изображений и шрифтов.
5. Проверить, что нет лишних client-компонентов.

## Критерии готовности
- npm run lint и npm run build без ошибок (кроме задачи 00, если проекта ещё нет)
- Задача отмечена в docs/tasks/README.md

## Следующая задача
docs/tasks/09-testing.md
