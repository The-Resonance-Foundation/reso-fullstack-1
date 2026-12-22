import { z } from "zod"
import { splitStudentName } from "@/lib/students/name"
import { SKILL_LEVELS } from "@/types/enums"

export const addStudentSchema = z.object({
  studentName: z
    .string("Enter your student's first and last name.")
    .trim()
    .max(100, "Keep the name under 100 characters.")
    .refine((name) => splitStudentName(name).last_name !== "", {
      error: "Enter your student's first and last name.",
    }),
  chapterId: z.uuid("Select a chapter."),
  instrument: z
    .string("Enter an instrument.")
    .trim()
    .min(1, "Enter an instrument.")
    .max(100, "Keep the instrument under 100 characters."),
  skillLevel: z.enum(SKILL_LEVELS, "Select a skill level.").optional(),
  consentsAccepted: z.literal("on", "Accept the policies and consents to continue."),
})
