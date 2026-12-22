import { z } from "zod"
import { pastDate } from "@/lib/validations/past-date"
import { VOLUNTEER_HOUR_CATEGORIES } from "@/types/enums"

export const MAX_HOURS_PER_DAY = 24

const entryId = z.uuid({ error: "We couldn't find that entry." })

export const volunteerHourSchema = z.object({
  // "org" means hours for the whole organization, with no chapter.
  chapterId: z.union([z.uuid(), z.literal("org")], { error: "Pick a chapter." }),
  category: z.enum(VOLUNTEER_HOUR_CATEGORIES, { error: "Pick a category." }),
  hours: z.coerce
    .number({ error: "Enter the number of hours." })
    .positive({ error: "Enter the number of hours." })
    .max(MAX_HOURS_PER_DAY, { error: "One entry can't be more than 24 hours." })
    .multipleOf(0.25, { error: "Use quarter hours, like 1.25 or 2.5." }),
  activityDate: pastDate,
  description: z
    .string()
    .trim()
    .max(1000, { error: "Keep the description under 1,000 characters." })
    .optional(),
})

/** An entry stays with the chapter it was logged for. */
export const volunteerHourUpdateSchema = volunteerHourSchema
  .omit({ chapterId: true })
  .extend({ id: entryId })

export const approveVolunteerHoursSchema = z.object({
  hourIds: z.array(entryId).min(1, { error: "Pick at least one entry." }).max(200, {
    error: "Approve up to 200 entries at a time.",
  }),
  /** The total the reviewer saw. The volunteer can still edit pending entries. */
  totalHours: z.coerce.number({ error: "Refresh the page and try again." }),
})

export const rejectVolunteerHoursSchema = z.object({
  hourId: entryId,
  reason: z
    .string({ error: "Say why, so they can fix it." })
    .trim()
    .min(3, { error: "Say why, so they can fix it." })
    .max(1000, { error: "Keep the reason under 1,000 characters." }),
})
