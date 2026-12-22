// Тексты админки. Она только на русском, поэтому перевода нет.
import type { BookingStatus } from "@/lib/admin-validation"

export const adminText = {
  title: "Админка",
  loading: "Загружаем...",
  signOut: "Выйти",
  errorTitle: "Не получилось загрузить страницу",
  errorText: "Проверьте интернет и попробуйте ещё раз. Если не помогает, проверьте настройки Supabase.",
  retry: "Попробовать ещё раз",
}

export const loginText = {
  title: "Вход для администратора",
  email: "Почта",
  password: "Пароль",
  submit: "Войти",
  enrollTitle: "Подключите второй фактор",
  enrollText:
    "Нужен один раз. Установите на телефон приложение с кодами, например Google Authenticator, и нажмите кнопку.",
  enrollStart: "Показать QR-код",
  enrollScan: "Отсканируйте код в приложении. Не получается - введите ключ вручную:",
  qrAlt: "QR-код для приложения с кодами",
  codeTitle: "Код из приложения",
  code: "Шесть цифр",
  codeSubmit: "Подтвердить",
  errors: {
    wrong: "Неверная почта или пароль.",
    wrongCode: "Неверный код. Дождитесь нового кода в приложении и введите его.",
    limited: "Слишком много попыток. Подождите 10 минут.",
    failed: "Не получилось. Проверьте интернет и попробуйте ещё раз.",
  },
}

export const bookingsText = {
  title: "Заявки",
  filterStatus: "Статус",
  allStatuses: "Все",
  from: "С даты",
  to: "По дату",
  phone: "Телефон",
  phonePlaceholder: "Номер или его часть",
  search: "Найти",
  reset: "Сбросить",
  empty: "Заявок не найдено.",
  more: "Показать ещё",
  status: "Статус заявки",
  note: "Заметка",
  save: "Сохранить",
  saved: "Сохранено",
  service: "Услуга",
  time: "Удобное время",
  language: "Язык",
  languages: { ru: "русский", kk: "казахский" } as Record<string, string>,
  errors: {
    denied: "Вход закончился. Обновите страницу и войдите снова.",
    failed: "Не получилось. Проверьте интернет и попробуйте ещё раз.",
  },
}

export const statusLabels: Record<BookingStatus, string> = {
  new: "Новая",
  confirmed: "Подтверждена",
  done: "Завершена",
  cancelled: "Отменена",
}
