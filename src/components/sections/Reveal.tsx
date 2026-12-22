"use client"

import { LazyMotion, MotionConfig } from "framer-motion"
import * as m from "framer-motion/m"

type RevealProps = {
  children: React.ReactNode
  className?: string
  delay?: number
}

// Движок анимаций загружается отдельно, после самой страницы: так она открывается быстрее.
const loadFeatures = () => import("./reveal-features").then((module) => module.default)

// Плавное появление блока при прокрутке. Не использовать для первого экрана: до загрузки скриптов блок не виден.
// reducedMotion="user": если в системе включено "уменьшить движение", сдвига нет - только мягкое проявление.
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">
        <m.div
          className={className}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "0px 0px -10% 0px" }}
          transition={{ duration: 0.4, ease: "easeOut", delay }}
        >
          {children}
        </m.div>
      </MotionConfig>
    </LazyMotion>
  )
}
