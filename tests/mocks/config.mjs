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
