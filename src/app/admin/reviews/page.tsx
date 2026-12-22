import { AdminPage } from "@/components/admin/AdminPage"
import { ContentList } from "@/components/admin/ContentList"
import { adminPages, contentText } from "@/content/admin"
import { listReviews } from "@/lib/admin-content"
import { formatDate } from "@/lib/format"

export default function ReviewsPage() {
  return (
    <AdminPage title={adminPages.reviews}>
      {async ({ supabase }) => (
        <ContentList
          addHref="/admin/reviews/new"
          empty={contentText.reviews.empty}
          items={(await listReviews(supabase)).map(({ id, name, date }) => ({
            href: `/admin/reviews/${id}`,
            title: name,
            subtitle: formatDate(date, "ru"),
          }))}
        />
      )}
    </AdminPage>
  )
}
