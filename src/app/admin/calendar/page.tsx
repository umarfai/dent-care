import { AdminCalendar } from "@/components/admin/AdminCalendar"
import { AdminPage } from "@/components/admin/AdminPage"
import { adminPages } from "@/content/admin"
import { loadAdminCalendar } from "@/lib/admin-calendar"
import { listDoctors, listServices } from "@/lib/admin-content"
import { addDays, adminDaysAhead, mondayOf, toClinicTime } from "@/lib/calendar"

export default function CalendarPage() {
  return (
    <AdminPage title={adminPages.calendar}>
      {async ({ supabase }) => {
        const [doctors, services] = await Promise.all([listDoctors(supabase), listServices(supabase)])
        const today = toClinicTime(new Date()).date
        const slugs = doctors.map(({ slug }) => slug)
        const monday = mondayOf(today)
        const [week, year] = await Promise.all([
          loadAdminCalendar(supabase, slugs, monday, addDays(monday, 6)),
          loadAdminCalendar(supabase, slugs, today, addDays(today, adminDaysAhead)),
        ])
        return (
          <AdminCalendar
            today={today}
            firstWeek={week}
            firstUpcoming={year.appointments}
            doctors={doctors.map(({ slug, name, hidden }) => ({ slug, name: name.ru, hidden }))}
            services={services.map(({ slug, title, minutes }) => ({ slug, title: title.ru, minutes }))}
          />
        )
      }}
    </AdminPage>
  )
}
