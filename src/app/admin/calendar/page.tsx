import { AdminCalendar } from "@/components/admin/AdminCalendar"
import { AdminPage } from "@/components/admin/AdminPage"
import { adminPages } from "@/content/admin"
import { loadAdminCalendar } from "@/lib/admin-calendar"
import { listDoctors, listServices } from "@/lib/admin-content"
import { addDays, adminDaysAhead, toClinicTime } from "@/lib/calendar"

export default function CalendarPage() {
  return (
    <AdminPage title={adminPages.calendar}>
      {async ({ supabase }) => {
        const [doctors, services] = await Promise.all([listDoctors(supabase), listServices(supabase)])
        const today = toClinicTime(new Date()).date
        return (
          <AdminCalendar
            today={today}
            firstPage={await loadAdminCalendar(
              supabase,
              doctors.map(({ slug }) => slug),
              today,
              addDays(today, adminDaysAhead)
            )}
            doctors={doctors.map(({ slug, name, hidden }) => ({ slug, name: name.ru, hidden }))}
            services={services.map(({ slug, title, minutes }) => ({ slug, title: title.ru, minutes }))}
          />
        )
      }}
    </AdminPage>
  )
}
