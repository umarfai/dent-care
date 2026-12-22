import { AdminPage } from "@/components/admin/AdminPage"
import { ScheduleEditor } from "@/components/admin/ScheduleEditor"
import { adminPages } from "@/content/admin"
import { listDoctors } from "@/lib/admin-content"
import { addDays, toClinicTime } from "@/lib/calendar"
import { loadCalendarData } from "@/lib/calendar-data"

export default function SchedulePage() {
  return (
    <AdminPage title={adminPages.schedule}>
      {async ({ supabase }) => {
        const doctors = (await listDoctors(supabase)).map(({ slug, name }) => ({ slug, name: name.ru }))
        const today = toClinicTime(new Date()).date
        // Прошедшие отпуска не показываем, будущие - на два года вперёд.
        const data = await loadCalendarData(
          supabase,
          doctors.map(({ slug }) => slug),
          today,
          addDays(today, 730)
        )
        return <ScheduleEditor doctors={doctors} hours={data.hours} daysOff={data.days_off} />
      }}
    </AdminPage>
  )
}
