// Врачи клиники. Заглушки: ФИО, стаж и фото заменить на реальные данные от заказчика.
// Образование и список услуг для страницы врача добавятся в задаче 05.
import type { Localized } from "./clinic"

export type Doctor = {
  slug: string
  name: Localized
  role: Localized
  experience: number
  photo: string
}

export const doctors: Doctor[] = [
  {
    slug: "aigerim-nurlanova",
    name: { ru: "Айгерим Нурланова", kk: "Әйгерім Нұрланова" },
    role: { ru: "Стоматолог-терапевт", kk: "Стоматолог-терапевт" },
    experience: 12,
    photo: "/images/doctors/doctor-1.svg",
  },
  {
    slug: "daniyar-seitkali",
    name: { ru: "Данияр Сейткали", kk: "Данияр Сейтқали" },
    role: { ru: "Хирург-имплантолог", kk: "Хирург-имплантолог" },
    experience: 15,
    photo: "/images/doctors/doctor-2.svg",
  },
  {
    slug: "elena-kim",
    name: { ru: "Елена Ким", kk: "Елена Ким" },
    role: { ru: "Врач-ортодонт", kk: "Ортодонт дәрігер" },
    experience: 9,
    photo: "/images/doctors/doctor-3.svg",
  },
  {
    slug: "marat-abenov",
    name: { ru: "Марат Абенов", kk: "Марат Әбенов" },
    role: { ru: "Детский стоматолог", kk: "Балалар стоматологы" },
    experience: 7,
    photo: "/images/doctors/doctor-4.svg",
  },
]
