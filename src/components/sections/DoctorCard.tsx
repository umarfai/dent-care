import Image from "next/image"
import { getLocale, getTranslations } from "next-intl/server"

import type { Doctor } from "@/content/doctors"
import { Link } from "@/i18n/navigation"
import type { Locale } from "@/i18n/routing"

export async function DoctorCard({ doctor }: { doctor: Doctor }) {
  const t = await getTranslations("home.doctors")
  const locale = (await getLocale()) as Locale

  return (
    <Link
      href={`/doctors/${doctor.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-card shadow-soft ring-1 ring-border outline-none transition-shadow hover:shadow-lifted focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative block aspect-[4/5] overflow-hidden bg-secondary">
        <Image
          src={doctor.photo}
          alt={t("photoAlt", { name: doctor.name[locale] })}
          fill
          unoptimized
          sizes="(min-width: 1024px) 270px, (min-width: 768px) 50vw, 75vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
        />
      </span>
      <span className="flex flex-col gap-1 p-5">
        <span className="text-lg font-semibold">{doctor.name[locale]}</span>
        <span className="text-muted-foreground">{doctor.role[locale]}</span>
        <span className="mt-2 text-sm font-semibold text-primary">
          {t("experience", { years: doctor.experience })}
        </span>
      </span>
    </Link>
  )
}
