import { AdminPage } from "@/components/admin/AdminPage"
import { ContentList } from "@/components/admin/ContentList"
import { adminPages } from "@/content/admin"
import { listDoctors } from "@/lib/admin-content"

export default function DoctorsPage() {
  return (
    <AdminPage title={adminPages.doctors}>
      {async ({ supabase }) => (
        <ContentList
          addHref="/admin/doctors/new"
          items={(await listDoctors(supabase)).map(({ slug, name, role, hidden }) => ({
            href: `/admin/doctors/${slug}`,
            title: name.ru,
            subtitle: role.ru,
            hidden,
          }))}
        />
      )}
    </AdminPage>
  )
}
