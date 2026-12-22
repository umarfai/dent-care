import { AdminPage } from "@/components/admin/AdminPage"
import { BookingList } from "@/components/admin/BookingList"
import { bookingsText } from "@/content/admin"
import { listBookings } from "@/lib/admin-bookings"

export default function BookingsPage() {
  return (
    <AdminPage title={bookingsText.title}>
      {async ({ supabase }) => (
        <BookingList
          firstPage={await listBookings(supabase, { status: "", from: "", to: "", phone: "", before: null })}
        />
      )}
    </AdminPage>
  )
}
