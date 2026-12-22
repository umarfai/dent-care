"use client"

import { useId, useState, useTransition } from "react"
import { useTranslations } from "next-intl"

import { requestCode, type SignInResult, verifyEmailCode } from "@/app/actions/cabinet"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { privacyHref } from "@/content/clinic"
import { Link } from "@/i18n/navigation"

// Вход без пароля: почта, затем код из письма.
export function LoginForm() {
  const t = useTranslations("cabinet.login")
  const id = useId()
  const [email, setEmail] = useState("")
  const [consent, setConsent] = useState(false)
  const [code, setCode] = useState("")
  const [codeSent, setCodeSent] = useState(false)
  const [error, setError] = useState<Exclude<SignInResult, "sent" | "signedIn"> | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    startTransition(async () => {
      setError(null)
      const result = await (codeSent ? verifyEmailCode(email, code) : requestCode(email, consent)).catch(
        () => "failed" as const
      )
      if (result === "sent") setCodeSent(true)
      // После верного кода сервер сам заменит форму кабинетом.
      else if (result !== "signedIn") setError(result)
    })
  }

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex w-full max-w-md flex-col gap-4 rounded-3xl bg-card p-6 shadow-soft md:p-8"
    >
      <h2 id={`${id}-title`} className="text-2xl font-bold">
        {t("title")}
      </h2>
      {codeSent ? (
        <>
          <p role="status" className="break-words">
            {t("sent", { email: email.trim() })}
          </p>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-code`}>{t("code")}</Label>
            <Input
              id={`${id}-code`}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={12}
              autoFocus
              aria-invalid={error === "wrongCode"}
              aria-describedby={error ? `${id}-error` : undefined}
            />
          </div>
        </>
      ) : (
        <>
          <p>{t("text")}</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}-email`}>{t("email")}</Label>
            <Input
              id={`${id}-email`}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              aria-required="true"
              aria-invalid={error === "email"}
              aria-describedby={error ? `${id}-error` : undefined}
            />
          </div>
          <div className="flex items-start gap-1">
            <span className="-ml-3 flex size-11 shrink-0 items-center justify-center">
              <input
                id={`${id}-consent`}
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                aria-required="true"
                aria-invalid={error === "consent"}
                className="size-5 cursor-pointer rounded-sm accent-primary outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </span>
            <label htmlFor={`${id}-consent`} className="cursor-pointer py-2.5 text-sm leading-relaxed">
              {t.rich("consent", {
                link: (chunks) => (
                  <Link href={privacyHref} target="_blank" className="text-primary underline underline-offset-4">
                    {chunks}
                  </Link>
                ),
              })}
            </label>
          </div>
        </>
      )}
      {error ? (
        <p id={`${id}-error`} role="alert" className="rounded-md bg-destructive/10 p-4 text-sm">
          {t(`errors.${error}`)}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {t(codeSent ? "enter" : "send")}
      </Button>
      {codeSent ? (
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            setCodeSent(false)
            setCode("")
            setError(null)
          }}
          className="min-h-11 rounded-md text-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t("another")}
        </button>
      ) : null}
    </form>
  )
}
