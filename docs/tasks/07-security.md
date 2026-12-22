# Задача 07. Безопасность

## Промпт для нового чата
```
Прочитай CLAUDE.md и docs/tasks/07-security.md. Выполни только эту задачу.
```

Спецификация: docs/spec/security.md

## Что сделать
1. Запустить /security-review и исправить найденное.
2. Заголовки безопасности в next.config (CSP и др.).
3. Rate limit для формы.
4. Экранирование текста для Telegram.
5. npm audit, исправить high/critical.
6. Supabase: RLS включён, с публичным ключом bookings не читается и не пишется.
7. Проверить, что секретов нет в клиентском бандле и в git.

## Критерии готовности
- npm run lint и npm run build без ошибок (кроме задачи 00, если проекта ещё нет)
- Задача отмечена в docs/tasks/README.md

## Следующая задача
docs/tasks/08-seo-performance.md
