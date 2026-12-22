import {
  Baby,
  Crown,
  Drill,
  Gem,
  HeartPulse,
  Layers,
  type LucideIcon,
  ShieldCheck,
  Smile,
  Sparkles,
  Stethoscope,
  Sun,
  Syringe,
} from "lucide-react"

import type { ServiceFields } from "@/lib/content-schema"

// В базе хранится название значка, а сам значок - здесь.
export const serviceIcons: Record<ServiceFields["icon"], LucideIcon> = {
  drill: Drill,
  sparkles: Sparkles,
  sun: Sun,
  syringe: Syringe,
  gem: Gem,
  layers: Layers,
  crown: Crown,
  "shield-check": ShieldCheck,
  baby: Baby,
  smile: Smile,
  stethoscope: Stethoscope,
  "heart-pulse": HeartPulse,
}
