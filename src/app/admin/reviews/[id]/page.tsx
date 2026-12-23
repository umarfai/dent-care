import { redirect } from "next/navigation"

import { AdminPage } from "@/components/admin/AdminPage"
import { ReviewEditor } from "@/components/admin/ReviewEditor"
import { adminPages } from "@/content/admin"
import { listReviews } from "@/lib/admin-content"

const newReview = { name: "", rating: 5, date: "", text: { ru: "", kk: "" } }

export default function ReviewPage({ params }: PageProps<"/admin/reviews/[id]">) {
  return (
    <AdminPage title={adminPages.review} localized>
      {async ({ supabase }) => {
        const { id } = await params
        if (id === "new") return <ReviewEditor id={null} initial={newReview} />

        const row = (await listReviews(supabase)).find((item) => item.id === id)
        if (!row) redirect("/admin/reviews")
        const { id: key, ...fields } = row
        return <ReviewEditor id={key} initial={fields} />
      }}
    </AdminPage>
  )
}
