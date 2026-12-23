import { redirect } from "next/navigation"

import { AdminPage } from "@/components/admin/AdminPage"
import { ServiceEditor } from "@/components/admin/ServiceEditor"
import { adminPages, contentText } from "@/content/admin"
import { listServices } from "@/lib/admin-content"
import { photoUrl } from "@/lib/content"
import type { ServiceFields } from "@/lib/content-schema"

const empty = { ru: "", kk: "" }
const newService: ServiceFields = {
  position: 100,
  hidden: false,
  icon: "sparkles",
  title: empty,
  short: empty,
  duration: empty,
  minutes: 30,
  about: empty,
  photo: "/images/hero-clinic.svg",
  steps: [],
  faq: [],
}

export default function ServicePage({ params }: PageProps<"/admin/services/[slug]">) {
  return (
    <AdminPage title={adminPages.service} localized>
      {async ({ supabase }) => {
        const { slug } = await params
        if (slug === "new") {
          return (
            <>
              <h2 className="text-xl font-bold">{contentText.services.newTitle}</h2>
              <ServiceEditor slug={null} initial={newService} photoUrl={newService.photo} />
            </>
          )
        }

        const row = (await listServices(supabase)).find((item) => item.slug === slug)
        if (!row) redirect("/admin/services")
        const { slug: key, ...fields } = row
        return (
          <>
            <h2 className="text-xl font-bold">{fields.title.ru}</h2>
            <ServiceEditor slug={key} initial={fields} photoUrl={photoUrl(fields.photo)} />
          </>
        )
      }}
    </AdminPage>
  )
}
