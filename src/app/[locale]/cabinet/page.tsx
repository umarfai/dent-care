import type { Metadata } from "next"
import { NextIntlClientProvider } from "next-intl"
import { getMessages, getTranslations } from "next-intl/server"
import { Suspense } from "react"

import { signOutPatient } from "@/app/actions/cabinet"
import { BookingButton } from "@/components/booking/BookingButton"
import { BookingItem } from "@/components/cabinet/BookingItem"
import { DeleteAccount } from "@/components/cabinet/DeleteAccount"
import { LoginForm } from "@/components/cabinet/LoginForm"
import { ProfileForm } from "@/components/cabinet/ProfileForm"
import { Container } from "@/components/layout/Container"
import { PageHeader } from "@/components/sections/PageHeader"
import { Button, buttonVariants } from "@/components/ui/button"
import { cabinetHref } from "@/content/clinic"
import { getContent } from "@/lib/content"
import { getPatientSession } from "@/lib/patient-auth"
import { canChange, loadBookings, loadProfile, splitBookings } from "@/lib/patient-bookings"
import { formatPhone } from "@/lib/phone"
import { pageMetadata } from "@/lib/seo"
import { cn } from "@/lib/utils"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cabinet")
  return {
    ...(await pageMetadata({ path: cabinetHref, title: t("title"), description: t("description") })),
    robots: { index: false, follow: false },
  }
}

// Личное содержимое: собирается при каждом запросе и не кешируется.
async function Cabinet() {
  const session = await getPatientSession()
  if (!session) return <LoginForm />

  const [t, { clinic }, bookings, profile] = await Promise.all([
    getTranslations("cabinet"),
    getContent(),
    loadBookings(session.supabase),
    loadProfile(session),
  ])
  const now = new Date()
  const { upcoming, past } = splitBookings(bookings, now)
  const contact = profile ? { name: profile.name, phone: formatPhone(profile.phone.slice(2)) } : undefined

  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <p className="break-all text-muted-foreground">{t("signedInAs", { email: session.email })}</p>
        <form action={signOutPatient}>
          <Button type="submit" variant="outline">
            {t("signOut")}
          </Button>
        </form>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="upcoming" className="flex flex-col items-start gap-4">
            <h2 id="upcoming" className="text-2xl font-bold tracking-tight">
              {t("upcoming")}
            </h2>
            {upcoming.length === 0 ? <p>{t("upcomingEmpty")}</p> : null}
            <div className="flex w-full flex-col gap-4 empty:hidden">
              {upcoming.map((booking) => (
                <BookingItem
                  key={booking.id}
                  booking={booking}
                  phone={clinic.phone}
                  upcoming
                  changeable={canChange(booking, now)}
                />
              ))}
            </div>
            <BookingButton contact={contact} className={cn(buttonVariants())}>
              {(await getTranslations("common"))("book")}
            </BookingButton>
            <p className="text-sm text-muted-foreground">{t("linkNote")}</p>
          </section>
          {past.length > 0 ? (
            <section aria-labelledby="past" className="flex flex-col gap-4">
              <h2 id="past" className="text-2xl font-bold tracking-tight">
                {t("past")}
              </h2>
              {past.map((booking) => (
                <BookingItem key={booking.id} booking={booking} phone={clinic.phone} upcoming={false} changeable={false} />
              ))}
            </section>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <ProfileForm profile={profile} phone={clinic.phone} />
          <DeleteAccount phone={clinic.phone} />
        </div>
      </div>
    </>
  )
}

export default async function CabinetPage() {
  const t = await getTranslations("cabinet")
  const { booking, cabinet } = await getMessages()

  return (
    <>
      <PageHeader title={t("title")} lead={t("lead")} />
      <Container className="py-12 md:py-16">
        <NextIntlClientProvider messages={{ booking, cabinet }}>
          <Suspense fallback={<p role="status">{t("loading")}</p>}>
            <Cabinet />
          </Suspense>
        </NextIntlClientProvider>
      </Container>
    </>
  )
}
