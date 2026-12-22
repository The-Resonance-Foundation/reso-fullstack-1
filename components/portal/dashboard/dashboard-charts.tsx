"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { formatCompact, formatCurrencyCompact } from "@/lib/format/number"

type TooltipRow = {
  label: string
  value: string
}

function ChartTooltip({ title, rows }: { title: string; rows: TooltipRow[] }) {
  return (
    <div className="surface-popover px-3 py-2">
      <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      {rows.map((row) => (
        <p key={row.label} className="mt-0.5 flex items-baseline gap-1.5">
          <span className="text-sm font-bold">{row.value}</span>
          <span className="text-xs text-muted-foreground">
            {row.label}
          </span>
        </p>
      ))}
    </div>
  )
}

const GRID = "var(--border)"
const AXIS_TICK = { fill: "var(--muted-foreground)", fontSize: 12 }

// Chart data uses plain dates ("2026-01-05"), which are read as UTC.
const dateLabel = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options })
  return (date: string) => formatter.format(new Date(date))
}
const monthLabel = dateLabel({ month: "short" })
const dayLabel = dateLabel({ weekday: "short" })
const weekLabel = dateLabel({ month: "short", day: "numeric" })

type DonationChartPoint = { month: string; total: number; count: number }

export function DonationsTrendChart({ data }: { data: DonationChartPoint[] }) {
  const points = data.map((d) => ({
    ...d,
    label: monthLabel(d.month),
  }))

  return (
    <ResponsiveContainer width="100%" height={250}>
      <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id="donationFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--gold)" stopOpacity={0.45} />
            <stop offset="100%" stopColor="var(--gold)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => formatCurrencyCompact(v)}
          width={52}
        />
        <Tooltip
          cursor={{ stroke: "var(--input)", strokeDasharray: "3 4", strokeWidth: 1 }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={String(label)}
                rows={[
                  {
                    label: `${payload[0].payload.count} donation${payload[0].payload.count === 1 ? "" : "s"}`,
                    value: formatCurrencyCompact(Number(payload[0].value ?? 0)),
                  },
                ]}
              />
            ) : null
          }
        />
        <Area
          type="monotone"
          dataKey="total"
          stroke="var(--navy)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
          fill="url(#donationFill)"
          activeDot={{
            r: 5,
            fill: "var(--card)",
            stroke: "var(--navy)",
            strokeWidth: 3,
          }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

type WeeklyBarPoint = { weekStart: string; count: number }

export function LessonsPerWeekChart({ data }: { data: WeeklyBarPoint[] }) {
  const points = data.map((d) => ({
    ...d,
    label: weekLabel(d.weekStart),
  }))
  const max = Math.max(0, ...points.map((p) => p.count))

  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
        <XAxis
          dataKey="label"
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
        />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={30}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={`Week of ${label}`}
                rows={[
                  {
                    label: "lessons",
                    value: formatCompact(Number(payload[0].value ?? 0)),
                  },
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="count" radius={[8, 8, 3, 3]} maxBarSize={28}>
          {points.map((p, i) => (
            <Cell
              key={i}
              fill={max > 0 && p.count === max ? "var(--gold)" : "var(--navy)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

export type PracticeDayPoint = { day: string; minutes: number }

export function PracticeWeekChart({ data }: { data: PracticeDayPoint[] }) {
  const points = data.map((d) => ({
    ...d,
    label: dayLabel(d.day),
  }))
  const max = Math.max(0, ...points.map((p) => p.minutes))

  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
        <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
        <YAxis
          tick={AXIS_TICK}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          width={30}
        />
        <Tooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload, label }) =>
            active && payload?.length ? (
              <ChartTooltip
                title={String(label)}
                rows={[
                  {
                    label: "minutes practiced",
                    value: formatCompact(Number(payload[0].value ?? 0)),
                  },
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="minutes" radius={[8, 8, 3, 3]} maxBarSize={28}>
          {points.map((p, i) => (
            <Cell
              key={i}
              fill={max > 0 && p.minutes === max ? "var(--gold)" : "var(--navy)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}
