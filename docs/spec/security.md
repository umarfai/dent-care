# Безопасность

- Секреты (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, SUPABASE_SECRET_KEY) только в переменных окружения, никогда в клиентском коде.
- Supabase: RLS включён на всех таблицах, публичного доступа к заявкам нет (docs/spec/backend.md).
- Валидация формы на сервере через Zod (клиентская — только для удобства).
- Защита от спама: honeypot-поле + rate limit (не больше 5 заявок с IP в 10 минут; таблица booking_attempts, вместо IP хранится HMAC-отпечаток).
- Экранирование пользовательского текста перед отправкой в Telegram.
- Заголовки безопасности в next.config: Content-Security-Policy, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
- HTTPS (Vercel по умолчанию).
- Чекбокс согласия на обработку персональных данных + страница политики конфиденциальности.
- npm audit без high/critical уязвимостей.
- Персональные данные пациентов не хранить в логах.
