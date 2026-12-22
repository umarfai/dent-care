// Данные главной страницы. Цифры и фото - заглушки, заменить на реальные от заказчика.
// Заголовки секций и подписи кнопок - в src/messages/*.json (раздел home).
import {
  Award,
  CalendarCheck,
  HandHeart,
  type LucideIcon,
  Microscope,
  ShieldCheck,
  Wallet,
} from "lucide-react"

import type { FaqItem, Localized } from "@/lib/content-schema"

export const heroImage = "/images/hero-clinic.svg"

// Цифры доверия на первом экране.
export const stats: { value: string; label: Localized }[] = [
  { value: "12", label: { ru: "лет работаем", kk: "жыл жұмыс істейміз" } },
  { value: "15 000+", label: { ru: "довольных пациентов", kk: "риза пациент" } },
  { value: "4,9", label: { ru: "рейтинг в 2ГИС", kk: "2ГИС рейтингі" } },
]

export const advantages: { icon: LucideIcon; title: Localized; text: Localized }[] = [
  {
    icon: HandHeart,
    title: { ru: "Лечим без боли", kk: "Ауыртпай емдейміз" },
    text: {
      ru: "Современная анестезия: вы почувствуете только лёгкий укол.",
      kk: "Заманауи жансыздандыру: тек жеңіл шаншуды сезесіз.",
    },
  },
  {
    icon: Wallet,
    title: { ru: "Честные цены", kk: "Әділ бағалар" },
    text: {
      ru: "Называем стоимость до начала лечения и не меняем её по ходу.",
      kk: "Бағаны емге дейін айтамыз және оны барысында өзгертпейміз.",
    },
  },
  {
    icon: ShieldCheck,
    title: { ru: "Гарантия на работу", kk: "Жұмысқа кепілдік" },
    text: {
      ru: "Даём письменную гарантию на пломбы, коронки и импланты.",
      kk: "Пломбаларға, қаптамаларға және имплантқа жазбаша кепілдік береміз.",
    },
  },
  {
    icon: Microscope,
    title: { ru: "Точная диагностика", kk: "Дәл диагностика" },
    text: {
      ru: "Компьютерная томография и микроскоп прямо в клинике.",
      kk: "Компьютерлік томография мен микроскоп клиниканың өзінде.",
    },
  },
  {
    icon: Award,
    title: { ru: "Опытные врачи", kk: "Тәжірибелі дәрігерлер" },
    text: {
      ru: "Каждый врач регулярно проходит обучение и стажировки.",
      kk: "Әр дәрігер үнемі оқудан және тағылымдамадан өтеді.",
    },
  },
  {
    icon: CalendarCheck,
    title: { ru: "Рассрочка 0%", kk: "0% бөліп төлеу" },
    text: {
      ru: "Можно лечиться сейчас, а платить частями без переплаты.",
      kk: "Қазір емделіп, артық төлемсіз бөліп төлеуге болады.",
    },
  },
]

// Примеры "до/после". Фото настоящие, но это не работы клиники: взяты с Wikimedia Commons по лицензии CC BY-SA,
// она требует указать автора и то, что снимок обрезан. Заменить на фото своих пациентов с их письменного согласия
// и тогда убрать credit: подпись «для примера» исчезнет сама.
export const cases: {
  before: string
  after: string
  title: Localized
  credit?: { author: string; href: string; license: string; licenseHref: string }
}[] = [
  {
    before: "/images/cases/veneers-before.jpg",
    after: "/images/cases/veneers-after.jpg",
    title: { ru: "Виниры", kk: "Винирлер" },
    credit: {
      author: "Yvul",
      href: "https://commons.wikimedia.org/wiki/File:Faccette_estetiche_confronto_prima_e_dopo.jpg",
      license: "CC BY-SA 4.0",
      licenseHref: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  {
    before: "/images/cases/braces-before.jpg",
    after: "/images/cases/braces-after.jpg",
    title: { ru: "Исправление прикуса", kk: "Тістемді түзету" },
    credit: {
      author: "Jeffrey Dorfman",
      href: "https://commons.wikimedia.org/wiki/File:Before_and_After_Photos_following_Orthodontic_Treatment_-_Teeth_Braces.jpg",
      license: "CC BY-SA 3.0",
      licenseHref: "https://creativecommons.org/licenses/by-sa/3.0/",
    },
  },
]

export const faq: FaqItem[] = [
  {
    question: { ru: "Будет ли больно?", kk: "Ауырта ма?" },
    answer: {
      ru: "Нет. Перед лечением мы делаем современную анестезию, а сам укол почти не чувствуется благодаря обезболивающему гелю.",
      kk: "Жоқ. Емнің алдында заманауи жансыздандыру жасаймыз, ал гельдің арқасында шаншудың өзі дерлік сезілмейді.",
    },
  },
  {
    question: { ru: "Есть ли гарантия?", kk: "Кепілдік бар ма?" },
    answer: {
      ru: "Да, мы даём письменную гарантию: на пломбы — 1 год, на коронки и виниры — до 3 лет, на импланты — пожизненно от производителя.",
      kk: "Иә, жазбаша кепілдік береміз: пломбаларға — 1 жыл, қаптамалар мен винирлерге — 3 жылға дейін, имплантқа — өндірушіден өмірлік.",
    },
  },
  {
    question: { ru: "Можно ли оплатить в рассрочку?", kk: "Бөліп төлеуге бола ма?" },
    answer: {
      ru: "Да, есть рассрочка 0% на срок до 12 месяцев через Kaspi. Оформление занимает несколько минут прямо в клинике.",
      kk: "Иә, Kaspi арқылы 12 айға дейін 0% бөліп төлеу бар. Рәсімдеу клиниканың өзінде бірнеше минут алады.",
    },
  },
  {
    question: { ru: "Принимаете ли вы детей?", kk: "Балаларды қабылдайсыздар ма?" },
    answer: {
      ru: "Да, с 3 лет. Детский врач помогает ребёнку привыкнуть к кабинету, а первый визит проходит в форме знакомства.",
      kk: "Иә, 3 жастан бастап. Балалар дәрігері балаға кабинетке үйренуге көмектеседі, ал алғашқы келу танысу түрінде өтеді.",
    },
  },
  {
    question: { ru: "Сколько стоит первая консультация?", kk: "Алғашқы кеңес қанша тұрады?" },
    answer: {
      ru: "Консультация с осмотром и планом лечения — бесплатно при записи через сайт.",
      kk: "Сайт арқылы жазылсаңыз, тексеру мен ем жоспары бар кеңес — тегін.",
    },
  },
]
