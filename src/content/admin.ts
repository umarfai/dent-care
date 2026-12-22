// Тексты админки. Она только на русском, поэтому перевода нет.
import type { BookingStatus } from "@/lib/admin-validation"
import type { ServiceFields, weekdays } from "@/lib/content-schema"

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

export const adminPages = {
  services: "Услуги",
  service: "Услуга",
  prices: "Цены",
  doctors: "Врачи",
  doctor: "Врач",
  reviews: "Отзывы",
  review: "Отзыв",
  clinic: "Контакты",
}

export const adminSections = [
  { href: "/admin", label: bookingsText.title },
  { href: "/admin/services", label: adminPages.services },
  { href: "/admin/prices", label: adminPages.prices },
  { href: "/admin/doctors", label: adminPages.doctors },
  { href: "/admin/reviews", label: adminPages.reviews },
  { href: "/admin/clinic", label: adminPages.clinic },
]

export const contentText = {
  navLabel: "Разделы админки",
  add: "Добавить",
  hiddenBadge: "Скрыто",
  save: "Сохранить",
  saving: "Сохраняем...",
  results: {
    saved: "Сохранено. На сайте изменение появится, когда вы откроете страницу второй раз.",
    denied: "Вход закончился. Скопируйте набранный текст, обновите страницу и войдите снова.",
    invalid: "Не сохранено: проверьте, что все поля заполнены правильно и на обоих языках.",
    taken: "Такой адрес страницы уже занят. Выберите другой.",
    failed: "Не получилось. Проверьте интернет и попробуйте ещё раз.",
  },
  languages: { ru: "по-русски", kk: "по-казахски" },
  remove: "Удалить",
  up: "Выше",
  down: "Ниже",
  slug: "Адрес страницы",
  slugHint: "Маленькие латинские буквы, цифры и дефис, например dental-crowns. Потом изменить нельзя.",
  position: "Порядок на сайте",
  positionHint: "Чем меньше число, тем выше в списке.",
  hidden: "Скрыть с сайта",
  photo: "Фото",
  photoHint: "Фото загрузится сразу, а на сайте появится после сохранения.",
  photoUploading: "Загружаем фото...",
  photoFailed: "Фото не загрузилось. Попробуйте другое: подойдут JPG и PNG.",
  services: {
    newTitle: "Новая услуга",
    title: "Название",
    short: "Короткое описание",
    duration: "Длительность",
    about: "Подробное описание",
    icon: "Значок",
    steps: "Этапы лечения",
    stepTitle: "Этап",
    stepText: "Описание этапа",
    faq: "Частые вопросы",
    question: "Вопрос",
    answer: "Ответ",
    pricesHint: "Цены меняются в разделе «Цены». Цена «от» считается сама: это самая низкая цена услуги.",
  },
  prices: {
    diagnostics: "Консультация и диагностика",
    name: "Название",
    price: "Цена, тенге (0 - бесплатно)",
    from: "Цена «от»",
    empty: "Цен пока нет.",
  },
  doctors: {
    newTitle: "Новый врач",
    name: "Имя и фамилия",
    role: "Специализация",
    experience: "Стаж, лет",
    about: "О враче",
    education: "Образование",
    year: "Год",
    educationTitle: "Учебное заведение или курс",
    services: "Какие услуги оказывает",
  },
  reviews: {
    name: "Имя пациента",
    rating: "Оценка, от 1 до 5",
    date: "Дата",
    text: "Текст отзыва",
    delete: "Удалить отзыв",
    confirm: "Удалить отзыв? Вернуть его кнопкой будет нельзя.",
    empty: "Отзывов пока нет.",
  },
  clinic: {
    phone: "Телефон",
    email: "Почта",
    city: "Город",
    address: "Адрес",
    schedule: "График работы",
    days: "Дни",
    opens: "Открываемся",
    closes: "Закрываемся",
    map: "Точка на карте",
    latitude: "Широта",
    longitude: "Долгота",
    mapHint: "Найдите клинику на Яндекс Картах, нажмите на точку и скопируйте координаты: сначала широта, потом долгота.",
    socials: "Соцсети",
    socialName: "Название",
    socialHref: "Ссылка, начинается с https://",
  },
}

export const iconLabels: Record<ServiceFields["icon"], string> = {
  drill: "Бормашина",
  sparkles: "Блеск",
  sun: "Солнце",
  syringe: "Шприц",
  gem: "Кристалл",
  layers: "Слои",
  crown: "Корона",
  "shield-check": "Щит",
  baby: "Ребёнок",
  smile: "Улыбка",
  stethoscope: "Стетоскоп",
  "heart-pulse": "Сердце",
}

export const weekdayLabels: Record<(typeof weekdays)[number], string> = {
  Monday: "Пн",
  Tuesday: "Вт",
  Wednesday: "Ср",
  Thursday: "Чт",
  Friday: "Пт",
  Saturday: "Сб",
  Sunday: "Вс",
}
