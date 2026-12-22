"use server"

import { revalidatePath } from "next/cache"
import { after } from "next/server"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { canAccessPortalFeatures, canManageEvents } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { tellGuests, type NoticeEvent } from "@/lib/events/notices"
import { canChangeEventStatus, canEditEvent } from "@/lib/events/rules"
import { hasPassed } from "@/lib/format/date"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import {
  attendanceSchema,
  eventSchema,
  eventStatusSchema,
  eventUpdateSchema,
  rsvpSchema,
} from "@/lib/validations/events"
import type { Event } from "@/types/database"
import { routes } from "@/lib/routes"

const NOT_YOUR_EVENT = "Only the people who run this event can change it."
const EVENT_JUST_CHANGED = "Someone else just changed this event. Refresh to see the latest."

export async function createEvent(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = eventSchema.safeParse({
    chapterId: formData.get("chapterId") || undefined,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    location: formData.get("location") || undefined,
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    capacity: formData.get("capacity") || undefined,
    status: formData.get("status") || "published",
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { chapterId, title, description, location, startsAt, endsAt, capacity, status } =
    validated.data
  if (!(await canManageEvents(chapterId))) {
    return {
      message: chapterId
        ? "You can only create events for a chapter you lead."
        : "Only the board, program administrators and corporate officers can create organization-wide events. Pick your chapter instead.",
    }
  }

  const { error } = await createAdminClient().from("events").insert({
    chapter_id: chapterId ?? null,
    title,
    description: description ?? null,
    location: location ?? null,
    starts_at: startsAt.toISOString(),
    ends_at: endsAt.toISOString(),
    capacity: capacity ?? null,
    status,
    created_by: user.id,
  })
  if (error) {
    console.error("createEvent", error.message)
    return { message: "We couldn't create the event. Please try again." }
  }

  revalidateEvents()
  return {
    success: true,
    message: status === "draft" ? "Draft saved." : "Event published.",
  }
}

export async function updateEvent(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = eventUpdateSchema.safeParse({
    eventId: formData.get("eventId"),
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    location: formData.get("location") || undefined,
    startsAt: formData.get("startsAt"),
    endsAt: formData.get("endsAt"),
    capacity: formData.get("capacity") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { eventId, title, description, location, startsAt, endsAt, capacity } = validated.data
  const event = await getManagedEvent(eventId)
  if (!event) return { message: NOT_YOUR_EVENT }
  if (!canEditEvent(event)) return { message: "This event is over or cancelled, so it can't be edited." }

  const admin = createAdminClient()
  if (capacity) {
    const { count } = await admin
      .from("event_rsvps")
      .select("id", { count: "exact", head: true })
      .eq("event_id", eventId)
      .eq("status", "going")
    if (count && count > capacity) {
      return { errors: { capacity: [`${count} people already said they're going.`] } }
    }
  }

  const { data: updated, error } = await admin
    .from("events")
    .update({
      title,
      description: description ?? null,
      location: location ?? null,
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      capacity: capacity ?? null,
    })
    .eq("id", eventId)
    .eq("status", event.status)
    .select("id, title, starts_at, ends_at, location")
  if (error) {
    console.error("updateEvent", error.message)
    return { message: "We couldn't save the event. Please try again." }
  }
  if (!updated.length) return { message: EVENT_JUST_CHANGED }

  const moved =
    Date.parse(event.starts_at) !== startsAt.getTime() ||
    Date.parse(event.ends_at) !== endsAt.getTime() ||
    event.location !== (location ?? null)
  if (moved && event.status === "published") after(() => tellGuests(updated[0], "changed", user.id))

  revalidateEvents(eventId)
  return { success: true, message: "Changes saved." }
}

export async function updateEventStatus(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = eventStatusSchema.safeParse({
    eventId: formData.get("eventId"),
    status: formData.get("status"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { eventId, status } = validated.data
  const event = await getManagedEvent(eventId)
  if (!event) return { message: NOT_YOUR_EVENT }
  if (!canChangeEventStatus(event.status, status)) {
    return { message: `An event that is ${event.status} can't be changed to ${status}.` }
  }
  if (status === "published" && hasPassed(event.ends_at)) {
    return { message: "This event's date has already passed, so it can't be published." }
  }
  if (status === "completed" && !hasPassed(event.starts_at)) {
    return { message: "This event hasn't started yet, so it can't be marked completed." }
  }

  const { data, error } = await createAdminClient()
    .from("events")
    .update({ status })
    .eq("id", eventId)
    .eq("status", event.status)
    .select("id")
  if (error) {
    console.error("updateEventStatus", error.message)
    return { message: "We couldn't update the event. Please try again." }
  }
  if (!data.length) {
    return { message: EVENT_JUST_CHANGED }
  }
  if (status === "cancelled" && event.status === "published" && !hasPassed(event.ends_at)) {
    after(() => tellGuests(event, "cancelled", user.id))
  }

  revalidateEvents(eventId)
  return { success: true, message: `Event ${status}.` }
}

export async function submitRsvp(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = rsvpSchema.safeParse({
    eventId: formData.get("eventId"),
    status: formData.get("status"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { eventId, status } = validated.data
  // Read with the member's own access, so only events they may see are found.
  const supabase = await getServerClientOrThrow()
  const { data: event } = await supabase
    .from("events")
    .select("status, ends_at")
    .eq("id", eventId)
    .maybeSingle()
  if (!event || !(await canAccessPortalFeatures())) {
    return { message: "That event could not be found." }
  }
  if (event.status !== "published" || hasPassed(event.ends_at)) {
    return { message: "RSVPs are closed for this event." }
  }

  // Update first: inserting over an earlier answer would count that person's
  // own seat against them.
  const changed = await supabase
    .from("event_rsvps")
    .update({ status })
    .eq("event_id", eventId)
    .eq("user_id", user.id)
    .select("id")
  const { error } = changed.data?.length || changed.error
    ? changed
    : await supabase
        .from("event_rsvps")
        .insert({ event_id: eventId, user_id: user.id, status })
  if (error) {
    // A database trigger counts the seats, so two people can't take the last one.
    if (/at capacity/i.test(error.message)) {
      return {
        message: "This event is full. You can answer Maybe and check back in case a spot opens.",
      }
    }
    console.error("submitRsvp", error.message)
    return { message: "We couldn't save your RSVP. Please try again." }
  }

  revalidateEvents(eventId)
  return { success: true, message: "RSVP saved." }
}

export async function recordAttendance(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = attendanceSchema.safeParse({
    eventId: formData.get("eventId"),
    userId: formData.get("userId"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { eventId, userId } = validated.data
  const event = await getManagedEvent(eventId)
  if (!event) return { message: NOT_YOUR_EVENT }
  if (event.status !== "published" && event.status !== "completed") {
    return { message: "People can only be checked in to a published event." }
  }
  if (!(await isInvited(event, userId))) {
    return { message: "Only members and people who answered the invitation can be checked in." }
  }

  // A second click keeps the first check-in time.
  const { error } = await createAdminClient()
    .from("event_attendance")
    .upsert(
      { event_id: eventId, user_id: userId, recorded_by: user.id },
      { onConflict: "event_id,user_id", ignoreDuplicates: true }
    )
  if (error) {
    console.error("recordAttendance", error.message)
    return { message: "We couldn't check that person in. Please try again." }
  }

  revalidatePath(routes.portal.event(eventId))
  return { success: true, message: "Checked in." }
}

type ManagedEvent = NoticeEvent & Pick<Event, "chapter_id" | "status">

/** The event, if this member may run it. */
async function getManagedEvent(eventId: string): Promise<ManagedEvent | null> {
  const { data: event } = await createAdminClient()
    .from("events")
    .select("id, chapter_id, status, title, starts_at, ends_at, location")
    .eq("id", eventId)
    .maybeSingle()
  return event && (await canManageEvents(event.chapter_id)) ? event : null
}

/** Answered the invitation, or belongs to the chapter (or, org-wide, to any). */
async function isInvited(event: ManagedEvent, userId: string) {
  const admin = createAdminClient()
  let membership = admin
    .from("user_roles")
    .select("id")
    .eq("user_id", userId)
    .eq("status", "active")
    .limit(1)
  if (event.chapter_id) membership = membership.eq("chapter_id", event.chapter_id)

  const [rsvps, roles] = await Promise.all([
    admin.from("event_rsvps").select("id").eq("event_id", event.id).eq("user_id", userId),
    membership,
  ])
  return Boolean(rsvps.data?.length || roles.data?.length)
}

function revalidateEvents(eventId?: string) {
  revalidatePath(routes.portal.events)
  revalidatePath(routes.portal.calendar)
  if (eventId) revalidatePath(routes.portal.event(eventId))
}
