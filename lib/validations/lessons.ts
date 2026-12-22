import { z } from "zod"
import { dateKey } from "@/lib/format/date"
import { hoursBetween, localDateTime } from "@/lib/validations/date-time"
import { pastDate } from "@/lib/validations/past-date"
import { ASSIGNMENT_STATUSES, ATTENDANCE_STATUSES } from "@/types/enums"

export const MAX_LESSON_HOURS = 4

const student = z.uuid({ error: "Please select a student." })
const missingLesson = "That lesson could not be found. Refresh the page and try again."

const timeOfDay = (message: string) =>
  z.string({ error: message }).regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: message })

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, { error: `Please keep this under ${max.toLocaleString("en-US")} characters.` })
    .optional()

export const availabilitySchema = z
  .object({
    chapterId: z.uuid({ error: "Please select a chapter." }),
    dayOfWeek: z.enum(["0", "1", "2", "3", "4", "5", "6"], { error: "Please select a day." }),
    startTime: timeOfDay("Enter a start time."),
    endTime: timeOfDay("Enter an end time."),
  })
  .refine((slot) => slot.endTime > slot.startTime, {
    path: ["endTime"],
    error: "The end time has to be after the start time.",
  })

export const scheduleLessonSchema = z
  .object({
    studentId: student,
    /** Only chapter leaders send this; a tutor schedules for themselves. */
    tutorUserId: z.uuid({ error: "Please select a tutor." }).optional(),
    scheduledStart: localDateTime("Enter a start date and time."),
    scheduledEnd: localDateTime("Enter an end date and time."),
    location: optionalText(200),
    meetingLink: z
      .url({
        protocol: /^https$/,
        error: "Enter a full web address that starts with https://",
      })
      .optional(),
  })
  .refine((lesson) => lesson.scheduledStart.getTime() > Date.now(), {
    path: ["scheduledStart"],
    error: "That start time has already passed. Pick a later one.",
  })
  .refine((lesson) => lesson.scheduledEnd > lesson.scheduledStart, {
    path: ["scheduledEnd"],
    error: "The lesson has to end after it starts.",
  })
  .refine(
    (lesson) => hoursBetween(lesson.scheduledStart, lesson.scheduledEnd) <= MAX_LESSON_HOURS,
    {
      path: ["scheduledEnd"],
      error: `A lesson can be up to ${MAX_LESSON_HOURS} hours long. Check the end date.`,
    }
  )

export const lessonLogSchema = z.object({
  lessonId: z.uuid({ error: missingLesson }),
  attendance: z.enum(ATTENDANCE_STATUSES, { error: "Please select attendance." }),
  topicsCovered: optionalText(2000),
  tutorNotes: optionalText(4000),
})

export const updateLessonStatusSchema = z.object({
  lessonId: z.uuid({ error: missingLesson }),
  status: z.enum(["completed", "cancelled", "no_show"], { error: "Choose a new status." }),
})

export const requestLessonSchema = z.object({
  studentId: student,
  tutorUserId: z.uuid({ error: "Please select a tutor." }),
  availabilityId: z.uuid({ error: "Please pick one of the tutor's weekly times." }),
  date: z.iso.date({ error: "Please pick a date." }),
  note: optionalText(1000),
})

export const decideLessonRequestSchema = z.object({
  requestId: z.uuid({ error: "That request could not be found." }),
  decision: z.enum(["approved", "declined"], { error: "Choose approve or decline." }),
})

export const practiceLogSchema = z.object({
  studentId: student,
  minutes: z.coerce
    .number({ error: "Enter the minutes as a number." })
    .int({ error: "Enter whole minutes." })
    .min(1, { error: "Minutes must be at least 1." })
    .max(600, { error: "One entry can be up to 600 minutes (10 hours)." }),
  practicedOn: pastDate.refine((date) => date >= oneYearAgo(), {
    error: "Practice can be logged for the past year only.",
  }),
  notes: optionalText(1000),
})

function oneYearAgo() {
  const today = dateKey()
  return `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`
}

export const assignmentSchema = z.object({
  studentId: student,
  title: z
    .string({ error: "Enter a title." })
    .trim()
    .min(2, { error: "Enter a title." })
    .max(200, { error: "Please keep the title under 200 characters." }),
  description: optionalText(4000),
  dueDate: z.iso
    .date({ error: "Pick a real due date." })
    .refine((date) => date >= dateKey(), { error: "The due date has already passed." })
    .optional(),
})

export const updateAssignmentStatusSchema = z.object({
  assignmentId: z.uuid({ error: "That assignment could not be found." }),
  status: z.enum(ASSIGNMENT_STATUSES, { error: "Choose a new status." }),
})

export const tutorAssignmentSchema = z.object({
  studentId: z.uuid({ error: "Please select a student." }),
  tutorUserId: z.uuid({ error: "Please select a tutor." }),
  chapterId: z.string().optional(),
})
