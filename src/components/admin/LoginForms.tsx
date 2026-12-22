"use client"

import { type ReactNode, useActionState } from "react"

import { type LoginError, signIn, startEnroll, verifyCode } from "@/app/actions/admin"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { loginText as text } from "@/content/admin"

const Panel = ({ title, children }: { title: string; children: ReactNode }) => (
  <Card>
    <CardHeader>
      <h1 className="text-2xl font-bold">{title}</h1>
    </CardHeader>
    <CardContent className="flex flex-col gap-4">{children}</CardContent>
  </Card>
)

const ErrorText = ({ error }: { error: LoginError }) =>
  error ? (
    <p role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
      {text.errors[error]}
    </p>
  ) : null

export function PasswordForm() {
  const [error, action, pending] = useActionState(signIn, null)
  return (
    <Panel title={text.title}>
      <form action={action} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">{text.email}</Label>
          <Input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">{text.password}</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        <ErrorText error={error} />
        <Button type="submit" size="lg" disabled={pending}>
          {text.submit}
        </Button>
      </form>
    </Panel>
  )
}

function CodeFields() {
  const [error, action, pending] = useActionState(verifyCode, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="code">{text.code}</Label>
        <Input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} required />
      </div>
      <ErrorText error={error} />
      <Button type="submit" size="lg" disabled={pending}>
        {text.codeSubmit}
      </Button>
    </form>
  )
}

export function CodeForm() {
  return (
    <Panel title={text.codeTitle}>
      <CodeFields />
    </Panel>
  )
}

export function EnrollForm() {
  const [state, action, pending] = useActionState(startEnroll, null)
  const started = state !== null && state !== "failed"
  return (
    <Panel title={text.enrollTitle}>
      {started ? (
        <>
          <p>{text.enrollScan}</p>
          <code className="text-sm break-all">{state.secret}</code>
          {/* Картинка уже внутри ответа (data:), оптимизировать её нечем. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={state.qrCode} alt={text.qrAlt} className="size-52 self-center" />
          <CodeFields />
        </>
      ) : (
        <form action={action} className="flex flex-col gap-4">
          <p>{text.enrollText}</p>
          <ErrorText error={state} />
          <Button type="submit" size="lg" disabled={pending}>
            {text.enrollStart}
          </Button>
        </form>
      )}
    </Panel>
  )
}
