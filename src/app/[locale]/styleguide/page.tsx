import type { Metadata } from "next"
import { ArrowRight, Phone } from "lucide-react"

import { styleguide as t } from "@/content/styleguide"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

// Временная страница. Удалить перед запуском сайта.
export const metadata: Metadata = {
  title: t.title,
  robots: { index: false, follow: false },
}

function Section({
  title,
  children,
  surface = false,
}: {
  title: string
  children: React.ReactNode
  surface?: boolean
}) {
  return (
    <section className={surface ? "bg-surface py-12 lg:py-16" : "py-12 lg:py-16"}>
      <div className="container-page">
        <h2 className="text-h2 mb-8">{title}</h2>
        {children}
      </div>
    </section>
  )
}

export default function StyleguidePage() {
  return (
    <main className="flex-1">
      <header className="border-b py-12 lg:py-16">
        <div className="container-page">
          <h1 className="text-h1">{t.title}</h1>
          <p className="text-lead mt-4 max-w-2xl text-muted-foreground">{t.lead}</p>
        </div>
      </header>

      <Section title={t.sections.colors}>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {t.colors.map((c) => (
            <div key={c.name} className="overflow-hidden rounded-xl bg-card shadow-soft ring-1 ring-border">
              <div className={`h-20 ${c.token}`} />
              <div className="p-3">
                <p className="text-sm font-semibold">{c.name}</p>
                <p className="text-sm text-muted-foreground">{c.hex}</p>
                <p className="text-sm text-muted-foreground">{c.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={t.sections.typography} surface>
        <div className="space-y-5">
          <p className="text-h1">{t.typography.h1}</p>
          <p className="text-h2">{t.typography.h2}</p>
          <p className="text-h3">{t.typography.h3}</p>
          <p className="text-lead max-w-2xl">{t.typography.lead}</p>
          <p className="max-w-2xl">{t.typography.body}</p>
          <p className="text-sm text-muted-foreground">{t.typography.muted}</p>
        </div>
      </Section>

      <Section title={t.sections.buttons}>
        <div className="flex flex-wrap items-center gap-3">
          <Button>{t.buttons.primary}</Button>
          <Button variant="secondary">{t.buttons.secondary}</Button>
          <Button variant="outline">
            <Phone data-icon="inline-start" />
            {t.buttons.outline}
          </Button>
          <Button variant="ghost">{t.buttons.ghost}</Button>
          <Button variant="link">
            {t.buttons.link}
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button size="sm">{t.buttons.small}</Button>
          <Button size="lg">{t.buttons.large}</Button>
          <Button size="icon" aria-label={t.buttons.iconLabel}>
            <Phone />
          </Button>
          <Button disabled>{t.buttons.disabled}</Button>
        </div>
      </Section>

      <Section title={t.sections.badges} surface>
        <div className="flex flex-wrap items-center gap-3">
          <Badge>{t.badges.default}</Badge>
          <Badge variant="secondary">{t.badges.secondary}</Badge>
          <Badge variant="warm">{t.badges.warm}</Badge>
          <Badge variant="outline">{t.badges.outline}</Badge>
        </div>
      </Section>

      <Section title={t.sections.form}>
        <div className="grid max-w-md gap-5">
          <div className="grid gap-2">
            <Label htmlFor="sg-name">{t.form.nameLabel}</Label>
            <Input id="sg-name" placeholder={t.form.namePlaceholder} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sg-phone">{t.form.phoneLabel}</Label>
            <Input id="sg-phone" type="tel" placeholder={t.form.phonePlaceholder} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sg-service">{t.form.serviceLabel}</Label>
            <Select items={[...t.form.services]}>
              <SelectTrigger id="sg-service" className="w-full">
                <SelectValue placeholder={t.form.servicePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {t.form.services.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="sg-error">{t.form.errorLabel}</Label>
            <Input
              id="sg-error"
              aria-invalid
              aria-describedby="sg-error-text"
              defaultValue="+998 90"
            />
            <p id="sg-error-text" className="text-sm text-destructive">
              {t.form.errorText}
            </p>
          </div>
          <Button className="w-full sm:w-auto sm:justify-self-start">{t.form.submit}</Button>
        </div>
      </Section>

      <Section title={t.sections.cards} surface>
        <div className="grid gap-6 md:grid-cols-3">
          {t.cards.map((c) => (
            <Card key={c.title} className="transition-shadow hover:shadow-lifted">
              <CardHeader>
                <CardTitle>{c.title}</CardTitle>
                <CardDescription>{c.description}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <p>{c.body}</p>
                <p className="mt-4 text-lg font-bold text-primary">{c.price}</p>
              </CardContent>
              <CardFooter>
                <Button variant="secondary" className="w-full">
                  {c.action}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </Section>

      <Section title={t.sections.accordion}>
        <Accordion className="max-w-2xl">
          {t.accordion.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Section>

      <Section title={t.sections.overlays} surface>
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger render={<Button />}>{t.dialog.trigger}</DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t.dialog.title}</DialogTitle>
                <DialogDescription>{t.dialog.description}</DialogDescription>
              </DialogHeader>
              <Input type="tel" aria-label={t.form.phoneLabel} placeholder={t.form.phonePlaceholder} />
              <DialogFooter>
                <DialogClose render={<Button variant="ghost" />}>{t.dialog.cancel}</DialogClose>
                <Button>{t.dialog.confirm}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Sheet>
            <SheetTrigger render={<Button variant="outline" />}>{t.sheet.trigger}</SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>{t.sheet.title}</SheetTitle>
                <SheetDescription>{t.sheet.description}</SheetDescription>
              </SheetHeader>
              <nav className="flex flex-col px-6">
                {t.sheet.links.map((link) => (
                  <a
                    key={link}
                    href="#"
                    className="border-b py-4 text-lg font-semibold transition-colors hover:text-primary"
                  >
                    {link}
                  </a>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>
      </Section>
    </main>
  )
}
