import { AdminPage } from "@/components/admin/AdminPage"
import { ClinicEditor } from "@/components/admin/ClinicEditor"
import { adminPages } from "@/content/admin"
import { getClinicRow } from "@/lib/admin-content"

export default function ClinicPage() {
  return (
    <AdminPage title={adminPages.clinic} localized>
      {async ({ supabase }) => {
        const { phone, email, city, address, schedule, latitude, longitude, socials } = await getClinicRow(supabase)
        return <ClinicEditor initial={{ phone, email, city, address, schedule, latitude, longitude, socials }} />
      }}
    </AdminPage>
  )
}
