"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { isParentAccount } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { parseLocalDateTime, weekdayOf } from "@/lib/format/date"
import { findScheduleConflict, isActiveTutorOf } from "@/lib/lessons/access"
import { notifyParentOfDecision, notifyTutorOfRequest } from "@/lib/lessons/request-notices"
import { revalidateTutorStudentPaths } from "@/lib/portal/revalidate"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { hoursBetween } from "@/lib/validations/date-time"
import {
  MAX_LESSON_HOURS,
  decideLessonRequestSchema,
  requestLessonSchema,
} from "@/lib/validations/lessons"
import type { LessonRequest, TutorAvailability } from "@/types/database"
import { routes } from "@/lib/routes"

const REQUESTS_PER_DAY = 10
const ALREADY_DECIDED = "This request was already answered or cancelled. Refresh to see the latest."

export async function requestLesson(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = requestLessonSchema.safeParse({
    studentId: formData.get("studentId"),
    tutorUserId: formData.get("tutorUserId"),
    availabilityId: formData.get("availabilityId"),
    date: formData.get("date"),
    note: formData.get("note") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  if (!(await isParentAccount())) {
    return { message: "Only parents can request lessons." }
  }

  const { studentId, tutorUserId, availabilityId, date, note } = validated.data
  const supabase = await getServerClientOrThrow()
  const { data: student } = await supabase
    .from("students")
    .select("id, chapter_id, first_name, last_name")
    .eq("id", studentId)
    .eq("parent_user_id", user.id)
    .eq("status", "active")
    .maybeSingle()
  if (!student || !(await isActiveTutorOf(tutorUserId, student))) {
    return { message: "You can only request lessons with your own student's tutor." }
  }

  const { data: slot } = await createAdminClient()
    .from("tutor_availability")
    .select("day_of_week, start_time, end_time")
    .eq("id", availabilityId)
    .eq("tutor_user_id", tutorUserId)
    .eq("chapter_id", student.chapter_id)
    .maybeSingle()
  if (!slot) return { message: "The tutor no longer offers that time. Pick another one." }

  const time = slotOn(slot, date)
  if ("problem" in time) return { message: time.problem }

  const conflict =
    (await findPendingRequest(user.id, tutorUserId, time)) ??
    (await findScheduleConflict({ tutorUserId, studentId, ...time }))
  if (conflict) return { message: conflict }

  const { error } = await supabase.from("lesson_requests").insert({
    chapter_id: student.chapter_id,
    student_id: studentId,
    parent_user_id: user.id,
    tutor_user_id: tutorUserId,
    availability_id: availabilityId,
    requested_start: time.start,
    requested_end: time.end,
    note: note ?? null,
  })
  if (error) {
    console.error("requestLesson", error.message)
    return { message: "We couldn't send the request. Please try again." }
  }

  await notifyTutorOfRequest({
    userId: tutorUserId,
    studentName: `${student.first_name} ${student.last_name}`,
    start: time.start,
  })
  revalidatePath(routes.portal.lessons)
  return { success: true, message: "Lesson request sent to the tutor." }
}

export async function cancelLessonRequest(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const requestId = z.uuid().safeParse(formData.get("requestId"))
  if (!requestId.success) return { message: "That request could not be found." }

  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("lesson_requests")
    .update({ status: "cancelled" })
    .eq("id", requestId.data)
    .eq("parent_user_id", user.id)
    .eq("status", "pending")
    .select("id")
  if (error) {
    console.error("cancelLessonRequest", error.message)
    return { message: "We couldn't cancel the request. Please try again." }
  }
  if (!data.length) return { message: ALREADY_DECIDED }

  revalidatePath(routes.portal.lessons)
  return { success: true, message: "Request cancelled." }
}

export async function decideLessonRequest(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = decideLessonRequestSchema.safeParse({
    requestId: formData.get("requestId"),
    decision: formData.get("decision"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const approved = validated.data.decision === "approved"
  const { data: request } = await createAdminClient()
    .from("lesson_requests")
    .select("*, students(first_name, last_name)")
    .eq("id", validated.data.requestId)
    .eq("tutor_user_id", user.id)
    .eq("status", "pending")
    .maybeSingle()
  if (!request) return { message: ALREADY_DECIDED }

  const problem = approved ? await approve(request) : await decline(request)
  if (problem) return { message: problem }

  await notifyParentOfDecision({
    userId: request.parent_user_id,
    studentName: request.students
      ? `${request.students.first_name} ${request.students.last_name}`
      : "your student",
    start: request.requested_start,
    approved,
  })
  revalidateTutorStudentPaths(request.student_id)
  return {
    success: true,
    message: approved ? "Request approved and lesson scheduled." : "Request declined.",
  }
}

type Slot = Pick<TutorAvailability, "day_of_week" | "start_time" | "end_time">

/** The slot's start and end on a given date, or why it can't be requested. */
function slotOn(slot: Slot, date: string): { start: string; end: string } | { problem: string } {
  const start = parseLocalDateTime(`${date}T${slot.start_time}`)
  const end = parseLocalDateTime(`${date}T${slot.end_time}`)
  if (!start || !end) return { problem: "Please pick another date." }
  if (weekdayOf(date) !== slot.day_of_week) {
    return { problem: "The tutor isn't available on that day of the week. Pick another date." }
  }
  if (start.getTime() <= Date.now()) {
    return { problem: "That time has already passed. Pick a later date." }
  }
  if (hoursBetween(start, end) > MAX_LESSON_HOURS) {
    return {
      problem: `That time is longer than ${MAX_LESSON_HOURS} hours. Message the tutor to agree on a lesson time.`,
    }
  }
  return { start: start.toISOString(), end: end.toISOString() }
}

/** Why a new request should wait, looking at the ones already sent. */
async function findPendingRequest(
  parentUserId: string,
  tutorUserId: string,
  { start, end }: { start: string; end: string }
): Promise<string | null> {
  const admin = createAdminClient()
  const yesterday = new Date(Date.now() - 86_400_000).toISOString()
  const [sameTime, sentToday] = await Promise.all([
    admin
      .from("lesson_requests")
      .select("parent_user_id")
      .eq("tutor_user_id", tutorUserId)
      .eq("status", "pending")
      .lt("requested_start", end)
      .gt("requested_end", start)
      .limit(1),
    admin
      .from("lesson_requests")
      .select("id", { count: "exact", head: true })
      .eq("parent_user_id", parentUserId)
      .gte("created_at", yesterday),
  ])

  const taken = sameTime.data?.[0]
  if (taken) {
    return taken.parent_user_id === parentUserId
      ? "You already asked for this time. The tutor will answer soon."
      : "Another family already asked for this time. Pick another one."
  }
  if ((sentToday.count ?? 0) >= REQUESTS_PER_DAY) {
    return "You've sent a lot of requests today. Please wait for the tutor to answer."
  }
  return null
}

async function decline(request: LessonRequest) {
  return (await claim(request, "declined")) ? null : ALREADY_DECIDED
}

/**
 * Claims the request before making the lesson, so two quick clicks can't make
 * two lessons. Returns why it didn't work, or null.
 */
async function approve(request: LessonRequest): Promise<string | null> {
  const { requested_start: start, requested_end: end, student_id, tutor_user_id } = request
  if (new Date(start).getTime() <= Date.now()) {
    return "That time has already passed. Decline the request and suggest another time."
  }
  if (!(await isActiveTutorOf(tutor_user_id, { id: student_id, chapter_id: request.chapter_id }))) {
    return "You are no longer this student's tutor."
  }
  const conflict = await findScheduleConflict({
    tutorUserId: tutor_user_id,
    studentId: student_id,
    start,
    end,
  })
  if (conflict) return conflict

  if (!(await claim(request, "approved"))) return ALREADY_DECIDED

  const admin = createAdminClient()
  const { data: lesson, error } = await admin
    .from("lessons")
    .insert({
      chapter_id: request.chapter_id,
      tutor_user_id,
      student_id,
      scheduled_start: start,
      scheduled_end: end,
      created_by: tutor_user_id,
    })
    .select("id")
    .single()
  if (error) {
    console.error("approve lesson request", error.message)
    await updateRequest(request.id, "approved", {
      status: "pending",
      decided_by: null,
      decided_at: null,
    })
    return "We couldn't create the lesson. Please try again."
  }

  await updateRequest(request.id, "approved", { lesson_id: lesson.id })
  return null
}

const claim = (request: LessonRequest, status: "approved" | "declined") =>
  updateRequest(request.id, "pending", {
    status,
    decided_by: request.tutor_user_id,
    decided_at: new Date().toISOString(),
  })

/** False when the request was no longer in the status we expected. */
async function updateRequest(
  id: string,
  from: LessonRequest["status"],
  changes: Partial<Pick<LessonRequest, "status" | "decided_by" | "decided_at" | "lesson_id">>
) {
  const { data, error } = await createAdminClient()
    .from("lesson_requests")
    .update(changes)
    .eq("id", id)
    .eq("status", from)
    .select("id")
  if (error) console.error("lesson request update", error.message)
  return Boolean(data?.length)
}
