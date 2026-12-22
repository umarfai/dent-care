import { AdminPage } from "@/components/admin/AdminPage"
import { ContentList } from "@/components/admin/ContentList"
import { adminPages } from "@/content/admin"
import { listServices } from "@/lib/admin-content"

export default function ServicesPage() {
  return (
    <AdminPage title={adminPages.services}>
      {async ({ supabase }) => (
        <ContentList
          addHref="/admin/services/new"
          items={(await listServices(supabase)).map(({ slug, title, hidden }) => ({
            href: `/admin/services/${slug}`,
            title: title.ru,
            subtitle: `/services/${slug}`,
            hidden,
          }))}
        />
      )}
    </AdminPage>
  )
}
