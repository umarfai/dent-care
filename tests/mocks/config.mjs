// Общие настройки поддельных Supabase и Telegram для тестов.
export const sitePort = 3100
export const mockPort = 3101
export const mockUrl = `http://127.0.0.1:${mockPort}`

export const testKey = "test-secret-key"
export const testChatId = "test-chat"

// Заявки с этого адреса поддельная база считает превысившими лимит.
export const limitedIp = "203.0.113.5"
// Заявку с этим именем поддельная база не сохраняет.
export const failingName = "Сбой Базы"
// На заявку с этим именем поддельная база не отвечает совсем.
export const hangingName = "Зависшая База"

// Вход в админку.
export const adminPassword = "correct-password"
export const adminCode = "123456"
// Администратор с подключённым вторым фактором.
export const adminEmail = "admin@example.com"
// Администратор, который входит впервые: второго фактора ещё нет.
export const newAdminEmail = "new-admin@example.com"
// Администратор, у которого вход истекает сразу: проверяем продление.
export const expiringAdminEmail = "expiring@example.com"
// Обычный пользователь: пароль верный, но в таблице admins его нет.
export const patientEmail = "patient@example.com"
// Код из письма для входа в кабинет: подходит к любой почте.
export const emailCode = "654321"
// На эту почту поддельная база больше не присылает коды: лимит исчерпан.
export const limitedEmail = "limited@example.com"
