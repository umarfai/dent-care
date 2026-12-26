"use client"

import { useActionState } from "react"

import { signIn } from "@/app/actions/admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginText as text } from "@/content/admin"

export function PasswordForm() {
  const [error, action, pending] = useActionState(signIn, null)
  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-bold">{text.title}</h1>
      </CardHeader>
      <CardContent>
        <form action={action} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">{text.email}</Label>
            <Input id="email" name="email" type="email" autoComplete="username" required />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">{text.password}</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {error ? (
            <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
              {text.errors[error]}
            </p>
          ) : null}
          <Button type="submit" size="lg" disabled={pending}>
            {text.submit}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
