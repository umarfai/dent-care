"use client"

import { MoveHorizontal } from "lucide-react"
import Image from "next/image"
import { useState } from "react"

type CompareSliderProps = {
  before: string
  after: string
  beforeAlt: string
  afterAlt: string
  beforeLabel: string
  afterLabel: string
  sliderLabel: string
}

// Слайдер сравнения: снимок "до" слева от ползунка, "после" - справа.
// Управление: мышью, пальцем или стрелками на клавиатуре (это обычный input range).
export function CompareSlider({
  before,
  after,
  beforeAlt,
  afterAlt,
  beforeLabel,
  afterLabel,
  sliderLabel,
}: CompareSliderProps) {
  const [position, setPosition] = useState(50)

  return (
    <div className="relative aspect-[10/7] overflow-hidden rounded-2xl bg-card shadow-soft ring-1 ring-border select-none">
      <Image src={after} alt={afterAlt} fill unoptimized sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
      <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        <Image src={before} alt={beforeAlt} fill unoptimized sizes="(min-width: 1024px) 560px, 100vw" className="object-cover" />
      </div>

      <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-foreground/75 px-3 py-1 text-sm font-semibold text-background">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute top-3 right-3 rounded-full bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">
        {afterLabel}
      </span>

      <div
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-background shadow-overlay"
        style={{ left: `${position}%` }}
        aria-hidden="true"
      >
        <span className="absolute top-1/2 left-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-background text-primary shadow-lifted">
          <MoveHorizontal className="size-5" />
        </span>
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={position}
        onChange={(event) => setPosition(Number(event.target.value))}
        aria-label={sliderLabel}
        className="peer absolute inset-0 size-full cursor-ew-resize appearance-none bg-transparent opacity-0"
      />
      <div className="pointer-events-none absolute inset-0 rounded-2xl ring-ring ring-inset peer-focus-visible:ring-3" aria-hidden="true" />
    </div>
  )
}
