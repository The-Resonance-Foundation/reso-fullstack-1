"use client"

import { useEffect, useId, useRef, useState } from "react"
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { dateKey, formatDateOnly, weekdayOf } from "@/lib/format/date"
import { cn } from "@/lib/utils"

/* Dates here are plain "yyyy-mm-dd" strings, so no time zone can shift them. */

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
]

type CalendarProps = {
  value: string
  onSelect: (date: string) => void
  /** Days before this can't be picked. */
  minDate?: string
  /** Only these weekdays (0 is Sunday) can be picked. */
  allowedWeekdays?: number[]
}

/** "yyyy-mm" for the month `offset` months away. */
function shiftMonth(month: string, offset: number) {
  const [year, number] = month.split("-").map(Number)
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7)
}

function daysOf(month: string) {
  const [year, number] = month.split("-").map(Number)
  const count = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return Array.from({ length: count }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`)
}

function Calendar({ value, onSelect, minDate, allowedWeekdays }: CalendarProps) {
  const today = dateKey()
  const [month, setMonth] = useState((value || minDate || today).slice(0, 7))
  const root = useRef<HTMLDivElement>(null)

  // The calendar opens inside dialogs that scroll, so bring it into view.
  useEffect(() => {
    root.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [])

  const days = daysOf(month)
  const [year, monthNumber] = month.split("-").map(Number)
  const arrowClass =
    "flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

  return (
    // The animation is on an inner element: while it plays, a scaled box measures small.
    <div ref={root} className="w-[266px] scroll-mb-4 select-none">
      <div className="animate-pop-in">
        <div className="flex items-center justify-between pb-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => setMonth(shiftMonth(month, -1))}
            className={arrowClass}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p aria-live="polite" className="text-sm font-semibold">
            {MONTHS[monthNumber - 1]} {year}
          </p>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => setMonth(shiftMonth(month, 1))}
            className={arrowClass}
          >
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-0.5 text-center">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1 text-xs font-semibold text-muted-foreground">
              {day}
            </span>
          ))}
          {days.map((day, index) => {
            const selected = day === value
            const disabled =
              (minDate !== undefined && day < minDate) ||
              (allowedWeekdays !== undefined && !allowedWeekdays.includes(weekdayOf(day)))
            return (
              <button
                key={day}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(day)}
                aria-label={formatDateOnly(day)}
                aria-pressed={selected}
                style={index === 0 ? { gridColumnStart: weekdayOf(day) + 1 } : undefined}
                className={cn(
                  "mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  disabled && "text-muted-foreground opacity-50",
                  !disabled && !selected && "hover:bg-accent",
                  selected && "bg-primary font-bold text-primary-foreground",
                  !selected && day === today && "ring-1 ring-inset ring-primary"
                )}
              >
                {index + 1}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

type DateFieldProps = {
  /** Submits "yyyy-mm-dd", or "yyyy-mm-ddThh:mm" when there is a time. */
  name: string
  id?: string
  required?: boolean
  placeholder?: string
  minDate?: string
  allowedWeekdays?: number[]
  defaultValue?: string
  onChange?: (date: string) => void
}

type PickerProps = DateFieldProps & {
  /** Joined to the date with a T, for the date and time field. */
  time?: string
  children?: React.ReactNode
}

function DatePicker({
  name,
  id,
  required,
  placeholder = "Pick a date",
  minDate,
  allowedWeekdays,
  defaultValue = "",
  onChange,
  time,
  children,
}: PickerProps) {
  const errorId = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState(defaultValue)
  const [missing, setMissing] = useState(false)

  const submitted = date && time !== undefined ? `${date}T${time}` : date

  function showMissing(event: React.FormEvent<HTMLInputElement>) {
    event.preventDefault()
    setMissing(true)
    const field = event.currentTarget
    if (field.form?.querySelector("input:invalid, select:invalid, textarea:invalid") === field) {
      button.current?.focus()
    }
  }

  return (
    <div>
      <div className="relative flex flex-wrap gap-2">
        {/* Not type="hidden": browsers skip `required` on hidden inputs. */}
        <input
          type="text"
          name={name}
          value={submitted}
          onChange={() => {}}
          onInvalid={showMissing}
          required={required}
          tabIndex={-1}
          aria-hidden
          className="sr-only"
        />
        <button
          ref={button}
          type="button"
          id={id}
          aria-expanded={open}
          aria-describedby={missing ? errorId : undefined}
          onClick={() => setOpen(!open)}
          className="field-control flex h-10 min-w-0 flex-[1_1_11rem] items-center gap-2.5 px-3 py-2 text-left text-base md:text-sm"
        >
          <CalendarDays className="h-4 w-4 flex-none text-primary" aria-hidden />
          <span className={cn("flex-1 truncate", !date && "text-muted-foreground")}>
            {date ? formatDateOnly(date) : placeholder}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 flex-none text-muted-foreground transition-transform",
              open && "rotate-180"
            )}
            aria-hidden
          />
        </button>
        {children}
      </div>
      {missing ? (
        <p id={errorId} role="alert" className="mt-1.5 text-sm text-destructive">
          Pick a date.
        </p>
      ) : null}
      {open ? (
        <div className="surface-inset mt-2 flex justify-center border border-border p-3">
          <Calendar
            value={date}
            minDate={minDate}
            allowedWeekdays={allowedWeekdays}
            onSelect={(next) => {
              setDate(next)
              setMissing(false)
              setOpen(false)
              button.current?.focus()
              onChange?.(next)
            }}
          />
        </div>
      ) : null}
    </div>
  )
}

export function DateField(props: DateFieldProps) {
  return <DatePicker {...props} />
}

export function DateTimeField({
  defaultTime = "16:00",
  ...props
}: Omit<DateFieldProps, "allowedWeekdays"> & { defaultTime?: string }) {
  const [time, setTime] = useState(defaultTime)

  return (
    <DatePicker {...props} time={time}>
      <input
        type="time"
        aria-label="Time"
        required
        value={time}
        onChange={(event) => setTime(event.target.value)}
        className="field-control h-10 w-32 flex-auto md:flex-none px-2.5 text-base md:text-sm"
      />
    </DatePicker>
  )
}
