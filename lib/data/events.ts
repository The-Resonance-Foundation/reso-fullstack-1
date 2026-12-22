import "server-only"

import { cache } from "react"
import { canManageEvents } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { type DateWindow, getLessonsForUser } from "@/lib/data/lessons"
import { getProfilesById } from "@/lib/data/profiles"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Event, EventRsvp } from "@/types/database"
import type { RsvpStatus } from "@/types/enums"

const EVENT_COLUMNS = "*, chapters(name, slug)"
const YEAR_MS = 365 * 24 * 60 * 60 * 1000
const MAX_EVENTS = 300

/**
 * Published and finished events the member may see, earliest first. The newest
 * are fetched first so that old events never push out upcoming ones.
 */
export const getEventsForUser = cache(
  async (window?: DateWindow): Promise<Event[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    let query = supabase
      .from("events")
      .select(EVENT_COLUMNS)
      .in("status", ["published", "completed"])
      .gte("starts_at", window?.from ?? new Date(Date.now() - YEAR_MS).toISOString())
      .order("starts_at", { ascending: false })
      .limit(MAX_EVENTS)
    if (window?.to) query = query.lte("starts_at", window.to)

    const { data, error } = await query
    if (error) {
      console.error("getEventsForUser", error.message)
      return []
    }
    return (data as Event[]).reverse()
  }
)

/** Adds the drafts, cancelled and past events a manager may see, newest first. */
export const getEventsForManager = cache(async (): Promise<Event[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_COLUMNS)
    .order("starts_at", { ascending: false })
    .limit(MAX_EVENTS)
  if (error) {
    console.error("getEventsForManager", error.message)
    return []
  }
  return data as Event[]
})

export type EventWithRsvp = Event & {
  goingCount: number
  userRsvpStatus: RsvpStatus | null
}

/** Adds the viewer's own answer and how many people are going, never who. */
export async function addRsvps(events: Event[]): Promise<EventWithRsvp[]> {
  if (!events.length) return []
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const ids = events.map((event) => event.id)

  const [going, own] = await Promise.all([
    countGoing(ids),
    supabase
      .from("event_rsvps")
      .select("event_id, status")
      .eq("user_id", user.id)
      .in("event_id", ids),
  ])
  if (own.error) console.error("addRsvps", own.error.message)
  const answers = new Map(own.data?.map((rsvp) => [rsvp.event_id, rsvp.status]))

  return events.map((event) => ({
    ...event,
    goingCount: going.get(event.id) ?? 0,
    userRsvpStatus: answers.get(event.id) ?? null,
  }))
}

/**
 * Members can only read their own RSVP, so the total needs the admin client.
 * Pass only events the member has already been allowed to see.
 */
async function countGoing(eventIds: string[]): Promise<Map<string, number>> {
  const { data, error } = await createAdminClient()
    .from("events")
    .select("id, event_rsvps(count)")
    .in("id", eventIds)
    .eq("event_rsvps.status", "going")
  if (error) {
    console.error("countGoing", error.message)
    return new Map()
  }
  return new Map(data.map((event) => [event.id, event.event_rsvps[0]?.count ?? 0]))
}

export type EventAttendee = {
  userId: string
  fullName: string
  rsvpStatus: RsvpStatus
  checkedInAt: string | null
}

export type EventWithMeta = Event & {
  goingCount: number
  userRsvp: EventRsvp | null
  /** Empty for anyone who doesn't run the event. */
  attendees: EventAttendee[]
}

export const getEventWithMeta = cache(
  async (eventId: string): Promise<EventWithMeta | null> => {
    const user = await verifySession()
    const supabase = await getServerClientOrThrow()
    const { data, error } = await supabase
      .from("events")
      .select(EVENT_COLUMNS)
      .eq("id", eventId)
      .maybeSingle()
    if (error) console.error("getEventWithMeta", error.message)
    if (!data) return null
    const event = data as Event

    const [going, own, canManage] = await Promise.all([
      countGoing([eventId]),
      supabase
        .from("event_rsvps")
        .select("*")
        .eq("event_id", eventId)
        .eq("user_id", user.id)
        .maybeSingle(),
      canManageEvents(event.chapter_id),
    ])
    if (own.error) console.error("getEventWithMeta rsvp", own.error.message)

    return {
      ...event,
      goingCount: going.get(eventId) ?? 0,
      userRsvp: own.data,
      attendees: canManage ? await getAttendees(eventId) : [],
    }
  }
)

/** Everyone who answered the invitation. For the event's managers only. */
async function getAttendees(eventId: string): Promise<EventAttendee[]> {
  const admin = createAdminClient()
  const [rsvps, attendance] = await Promise.all([
    admin.from("event_rsvps").select("user_id, status").eq("event_id", eventId),
    admin.from("event_attendance").select("user_id, checked_in_at").eq("event_id", eventId),
  ])
  const error = rsvps.error ?? attendance.error
  if (error) {
    console.error("getAttendees", error.message)
    return []
  }

  const people = await getProfilesById(rsvps.data!.map((rsvp) => rsvp.user_id))
  const checkIns = new Map(attendance.data!.map((row) => [row.user_id, row.checked_in_at]))
  return rsvps.data!.map((rsvp) => ({
    userId: rsvp.user_id,
    fullName: people.get(rsvp.user_id)?.full_name ?? "Member",
    rsvpStatus: rsvp.status,
    checkedInAt: checkIns.get(rsvp.user_id) ?? null,
  }))
}

export type CalendarItem = {
  id: string
  title: string
  start: string
  end: string
  type: "lesson" | "event"
  chapterName?: string
}

export const getCalendarItems = cache(
  async (window?: DateWindow): Promise<CalendarItem[]> => {
    const [lessons, events] = await Promise.all([
      getLessonsForUser(window),
      getEventsForUser(window),
    ])

    const lessonItems: CalendarItem[] = lessons
      .filter((lesson) => lesson.status !== "cancelled")
      .map((lesson) => ({
        id: lesson.id,
        title: `${lesson.students?.first_name ?? "Student"} ${lesson.students?.last_name ?? ""}`.trim(),
        start: lesson.scheduled_start,
        end: lesson.scheduled_end,
        type: "lesson",
        chapterName: lesson.chapters?.name,
      }))

    const eventItems: CalendarItem[] = events.map((event) => ({
      id: event.id,
      title: event.title,
      start: event.starts_at,
      end: event.ends_at,
      type: "event",
      chapterName: event.chapters?.name ?? "Organization-wide",
    }))

    return [...lessonItems, ...eventItems].sort(
      (a, b) => new Date(a.start).getTime() - new Date(b.start).getTime()
    )
  }
)
