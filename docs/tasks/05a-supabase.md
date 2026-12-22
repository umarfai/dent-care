# Задача 05a. База данных Supabase

## Промпт для нового чата
```
Прочитай CLAUDE.md и docs/tasks/05a-supabase.md. Выполни только эту задачу.
```

Спецификация: docs/spec/backend.md

## Что сделать
1. Дать пользователю короткие шаги: создать проект на supabase.com, найти URL и секретный ключ, вписать их в .env.local самому. Не просить присылать ключ в чат.
2. По желанию подключить Supabase MCP (актуальную команду взять из документации Supabase), только к этому проекту.
3. Установить @supabase/supabase-js и server-only.
4. Создать миграцию таблицы bookings в supabase/migrations/ с ограничениями и RLS. Применить её: через MCP с согласия пользователя или дать SQL для SQL Editor.
5. Создать src/lib/supabase.ts (серверный клиент) и src/lib/bookings.ts (createBooking).
6. Добавить SUPABASE_URL и SUPABASE_SECRET_KEY в .env.example.
7. Проверить: тестовая заявка с сервера сохраняется, с публичным ключом таблица не читается и не пишется. Тестовую строку удалить.

Форму и Telegram не делать, это задача 06.

## Критерии готовности
- Обе проверки из пункта 7 пройдены
- npm run lint и npm run build без ошибок
- Задача отмечена в docs/tasks/README.md

## Следующая задача
docs/tasks/06-booking.md
