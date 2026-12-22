import { redirect } from "next/navigation"
import { Suspense } from "react"

import { signOut } from "@/app/actions/admin"
import { BookingList } from "@/components/admin/BookingList"
import { Container } from "@/components/layout/Container"
import { Button } from "@/components/ui/button"
import { adminText, bookingsText } from "@/content/admin"
import { requireAdmin } from "@/lib/admin-auth"
import { listBookings } from "@/lib/admin-bookings"

async function Bookings() {
  const session = await requireAdmin()
  if (!session) redirect("/admin/login")

  const firstPage = await listBookings(session.supabase, { status: "", from: "", to: "", phone: "", before: null })
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{bookingsText.title}</h1>
        <form action={signOut} className="flex flex-wrap items-center gap-3">
          <span className="text-sm break-all text-muted-foreground">{session.email}</span>
          <Button type="submit" variant="outline">
            {adminText.signOut}
          </Button>
        </form>
      </div>
      <BookingList firstPage={firstPage} />
    </>
  )
}

export default function AdminPage() {
  return (
    <Container className="flex flex-col gap-6 py-6 md:py-10">
      <main className="contents">
        <Suspense fallback={<p role="status">{adminText.loading}</p>}>
          <Bookings />
        </Suspense>
      </main>
    </Container>
  )
}
