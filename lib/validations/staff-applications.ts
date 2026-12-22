import { z } from "zod"
import { CORPORATE_POSITIONS, OFFICER_POSITIONS } from "@/types/enums"

const chapterId = z.uuid("Select a chapter.")
const message = z
  .string()
  .trim()
  .max(2000, "Keep your message under 2,000 characters.")
  .optional()

const instrument = z
  .string("Enter your main instrument.")
  .trim()
  .min(1, "Enter your main instrument.")
  .max(100, "Keep the instrument under 100 characters.")

const officerApplication = z.discriminatedUnion(
  "requestedRole",
  [
    z.object({
      type: z.literal("officer"),
      requestedRole: z.enum(OFFICER_POSITIONS),
      chapterId,
      message,
    }),
    // These serve the whole organization, so they never have a chapter.
    z.object({
      type: z.literal("officer"),
      requestedRole: z.enum(CORPORATE_POSITIONS),
      chapterId: z.undefined("This position isn't tied to a chapter.").optional(),
      message,
    }),
  ],
  "Select a position."
)

export const staffApplicationSchema = z.discriminatedUnion(
  "type",
  [
    z.object({ type: z.literal("tutor"), chapterId, instrument, message }),
    z.object({ type: z.literal("volunteer"), chapterId, message }),
    officerApplication,
  ],
  "Select a position."
)
