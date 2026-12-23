import { redirect } from "next/navigation"

import { AdminPage } from "@/components/admin/AdminPage"
import { DoctorEditor } from "@/components/admin/DoctorEditor"
import { adminPages, contentText } from "@/content/admin"
import { listDoctors, listServices } from "@/lib/admin-content"
import { photoUrl } from "@/lib/content"
import type { DoctorFields } from "@/lib/content-schema"

const empty = { ru: "", kk: "" }
const newDoctor: DoctorFields = {
  position: 100,
  hidden: false,
  name: empty,
  role: empty,
  experience: 0,
  photo: "/images/doctors/doctor-1.svg",
  about: empty,
  education: [],
  services: [],
}

export default function DoctorPage({ params }: PageProps<"/admin/doctors/[slug]">) {
  return (
    <AdminPage title={adminPages.doctor} localized>
      {async ({ supabase }) => {
        const { slug } = await params
        const services = (await listServices(supabase)).map((item) => ({ slug: item.slug, title: item.title.ru }))
        if (slug === "new") {
          return (
            <>
              <h2 className="text-xl font-bold">{contentText.doctors.newTitle}</h2>
              <DoctorEditor slug={null} initial={newDoctor} photoUrl={newDoctor.photo} services={services} />
            </>
          )
        }

        const row = (await listDoctors(supabase)).find((item) => item.slug === slug)
        if (!row) redirect("/admin/doctors")
        const { slug: key, ...fields } = row
        return (
          <>
            <h2 className="text-xl font-bold">{fields.name.ru}</h2>
            <DoctorEditor slug={key} initial={fields} photoUrl={photoUrl(fields.photo)} services={services} />
          </>
        )
      }}
    </AdminPage>
  )
}
