"use client"

import { useEffect, useRef, useState } from "react"
import { animate, motion, useReducedMotion } from "motion/react"
import { Card } from "@/components/ui/card"
import { formatCompact, formatCurrencyCompact } from "@/lib/format/number"

/** Serializable formatter variants (functions can't cross the RSC boundary). */
type StatFormat = "number" | "currency" | "minutes"

const FORMATTERS: Record<StatFormat, (n: number) => string> = {
  number: formatCompact,
  currency: formatCurrencyCompact,
  minutes: (n) => `${formatCompact(n)} min`,
}

type StatCardProps = {
  label: string
  /** Counts up from zero when the page opens. */
  value: number
  format?: StatFormat
  /** Pre-rendered icon node (rendered on the server, serialized as JSX). */
  icon: React.ReactNode
  hint?: string
  /** 0-based position for staggered entrance. */
  index?: number
}

function AnimatedValue({ value, format }: { value: number; format: StatFormat }) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(FORMATTERS[format](0))
  const ran = useRef(false)

  useEffect(() => {
    const fmtNow = FORMATTERS[format]
    if (reduceMotion || ran.current) {
      setDisplay(fmtNow(value))
      return
    }
    ran.current = true
    const controls = animate(0, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplay(fmtNow(Math.round(latest))),
      onComplete: () => setDisplay(fmtNow(value)),
    })
    return () => controls.stop()
  }, [value, format, reduceMotion])

  return (
    <span className="text-[26px] font-bold leading-none tracking-tight">
      {display}
    </span>
  )
}

export function StatCard({
  label,
  value,
  format = "number",
  icon,
  hint,
  index = 0,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.35, ease: [0.21, 1.02, 0.73, 1] }}
      whileHover={{ y: -2 }}
    >
      <Card className="h-full p-4 sm:p-5 transition-shadow hover:shadow-md">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <AnimatedValue value={value} format={format} />
            {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
          </div>
          <span className="hidden h-10 w-10 shrink-0 sm:flex items-center justify-center rounded-xl bg-gold-soft text-primary [&_svg]:h-5 [&_svg]:w-5">
            {icon}
          </span>
        </div>
      </Card>
    </motion.div>
  )
}
