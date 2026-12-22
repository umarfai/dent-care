# Задача 06. Онлайн-запись и Telegram

## Промпт для нового чата
```
Прочитай CLAUDE.md и docs/tasks/06-booking.md. Выполни только эту задачу.
```

Спецификация: docs/spec/ui-ux.md, docs/spec/security.md, docs/spec/backend.md

## Что сделать
1. Форма записи (Dialog + отдельный блок): имя, телефон с маской +7, услуга, время, согласие.
2. react-hook-form + Zod, та же схема на сервере.
3. Server Action сохраняет заявку в Supabase (createBooking из src/lib/bookings.ts), затем отправляет уведомление в Telegram (src/lib/telegram.ts). Сбой Telegram не должен терять заявку.
4. Honeypot-поле против ботов.
5. Состояния: загрузка, ошибка, «Спасибо, мы перезвоним».
6. Дать пользователю короткую инструкцию: как создать бота через @BotFather, узнать chat_id и вписать в .env.local.

## Критерии готовности
- npm run lint и npm run build без ошибок (кроме задачи 00, если проекта ещё нет)
- Задача отмечена в docs/tasks/README.md

## Следующая задача
docs/tasks/07-security.md
