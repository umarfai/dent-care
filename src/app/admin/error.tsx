"use client"

import { Button } from "@/components/ui/button"
import { adminText } from "@/content/admin"

export default function AdminError() {
  return (
    <main className="mx-auto flex max-w-md flex-col items-start gap-4 px-4 py-16">
      <h1 className="text-2xl font-bold">{adminText.errorTitle}</h1>
      <p>{adminText.errorText}</p>
      <Button onClick={() => window.location.reload()}>{adminText.retry}</Button>
    </main>
  )
}
