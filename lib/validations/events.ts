import { z } from "zod"
import { hoursBetween, localDateTime } from "@/lib/validations/date-time"
import { EVENT_STATUSES, RSVP_STATUSES } from "@/types/enums"

const MAX_EVENT_DAYS = 7

const event = z.uuid({ error: "That event could not be found." })
const wholeNumber = "Enter how many people can come as a whole number, or leave it blank."

const eventDetails = z
  .object({
    title: z
      .string({ error: "Enter a title." })
      .trim()
      .min(2, { error: "Enter a title." })
      .max(200, { error: "Please keep the title under 200 characters." }),
    description: z
      .string()
      .trim()
      .max(5000, { error: "Please keep the description under 5,000 characters." })
      .optional(),
    location: z
      .string()
      .trim()
      .max(300, { error: "Please keep the location under 300 characters." })
      .optional(),
    startsAt: localDateTime("Pick a start date and time."),
    endsAt: localDateTime("Pick an end date and time."),
    capacity: z.coerce
      .number({ error: wholeNumber })
      .int({ error: wholeNumber })
      .min(1, { error: "At least one person has to be able to come." })
      .max(100_000, { error: "That number is too large." })
      .optional(),
  })
  .refine((e) => e.endsAt > e.startsAt, {
    path: ["endsAt"],
    error: "The event has to end after it starts.",
  })
  .refine((e) => e.endsAt.getTime() > Date.now(), {
    path: ["endsAt"],
    error: "That time has already passed. Pick a later one.",
  })
  .refine((e) => hoursBetween(e.startsAt, e.endsAt) <= MAX_EVENT_DAYS * 24, {
    path: ["endsAt"],
    error: `An event can last up to ${MAX_EVENT_DAYS} days. Check the end date.`,
  })

export const eventSchema = eventDetails.safeExtend({
  /** Missing for an organization-wide event. */
  chapterId: z.uuid({ error: "Please select a chapter." }).optional(),
  status: z.enum(["draft", "published"], { error: "Choose publish or draft." }),
})

/** Who an event is for stays as it was: people may have answered already. */
export const eventUpdateSchema = eventDetails.safeExtend({ eventId: event })

export const eventStatusSchema = z.object({
  eventId: event,
  status: z.enum(EVENT_STATUSES, { error: "Choose a new status." }),
})

export const rsvpSchema = z.object({
  eventId: event,
  status: z.enum(RSVP_STATUSES, { error: "Choose going, maybe or can't go." }),
})

export const attendanceSchema = z.object({
  eventId: event,
  userId: z.uuid({ error: "That person could not be found." }),
})
