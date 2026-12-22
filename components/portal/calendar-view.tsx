"use client"

import { useRouter } from "next/navigation"
import FullCalendar from "@fullcalendar/react"
import dayGridPlugin from "@fullcalendar/daygrid"
import interactionPlugin from "@fullcalendar/interaction"
import { EmptyState } from "@/components/ui/empty-state"
import { CalendarDays } from "lucide-react"
import type { CalendarItem } from "@/lib/data/events"
import { toLocalInputValue } from "@/lib/format/date"
import { routes } from "@/lib/routes"
import "./calendar-view.css"

const LESSON_COLOR = "var(--navy)"
const EVENT_COLOR = "var(--gold)"

function CalendarLegend() {
  return (
    <div className="portal-calendar-legend mb-3 flex flex-wrap items-center gap-4 text-xs">
      <span className="inline-flex items-center gap-1.5">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: LESSON_COLOR }}
          aria-hidden
        />
        Lessons
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: EVENT_COLOR }}
          aria-hidden
        />
        Events
      </span>
    </div>
  )
}

export function CalendarView({ items }: { items: CalendarItem[] }) {
  const router = useRouter()

  if (!items.length) {
    return (
      <div className="portal-calendar">
        <CalendarLegend />
        <EmptyState
          icon={<CalendarDays aria-hidden />}
          title="Nothing on the calendar yet"
          description="Your lessons and events will show up here."
        />
      </div>
    )
  }

  // Wall-clock times, so everyone sees Central time wherever they are.
  const events = items.map((item) => {
    const isLesson = item.type === "lesson"
    const color = isLesson ? LESSON_COLOR : EVENT_COLOR
    return {
      id: `${item.type}-${item.id}`,
      title: item.title,
      start: toLocalInputValue(item.start),
      end: toLocalInputValue(item.end),
      url: isLesson ? routes.portal.lessons : `${routes.portal.events}/${item.id}`,
      backgroundColor: color,
      borderColor: color,
      textColor: isLesson ? "var(--primary-foreground)" : "var(--navy-deep)",
    }
  })

  return (
    <div className="portal-calendar rounded-lg border border-border bg-card p-3">
      <CalendarLegend />
      <FullCalendar
        plugins={[dayGridPlugin, interactionPlugin]}
        initialView="dayGridMonth"
        now={() => toLocalInputValue(Date.now())}
        events={events}
        eventClick={({ event, jsEvent }) => {
          jsEvent.preventDefault()
          router.push(event.url)
        }}
        height="auto"
        headerToolbar={{
          left: "prev,next today",
          center: "title",
          right: "dayGridMonth,dayGridWeek",
        }}
        eventDisplay="block"
      />
    </div>
  )
}
