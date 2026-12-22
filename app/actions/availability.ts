"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { tutorsInChapter } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { availabilitySchema } from "@/lib/validations/lessons"
import { routes } from "@/lib/routes"

/** Postgres raises this when two of a tutor's times on one day overlap. */
const OVERLAP = "23P01"

export async function addAvailability(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = availabilitySchema.safeParse({
    chapterId: formData.get("chapterId"),
    dayOfWeek: formData.get("dayOfWeek"),
    startTime: formData.get("startTime"),
    endTime: formData.get("endTime"),
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { chapterId, dayOfWeek, startTime, endTime } = validated.data
  if (!(await tutorsInChapter(chapterId))) {
    return { message: "You can only add times for a chapter you tutor in." }
  }

  const supabase = await getServerClientOrThrow()
  const { error } = await supabase.from("tutor_availability").insert({
    tutor_user_id: user.id,
    chapter_id: chapterId,
    day_of_week: Number(dayOfWeek),
    start_time: startTime,
    end_time: endTime,
  })
  if (error?.code === OVERLAP) {
    return { message: "This overlaps a time you already added. Change one of them." }
  }
  if (error) {
    console.error("addAvailability", error.message)
    return { message: "We couldn't add that time. Please try again." }
  }

  revalidateAvailability()
  return { success: true, message: "Availability added." }
}

export async function deleteAvailability(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get("id"))
  if (!id.success) return { message: "That time could not be found." }

  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("tutor_availability")
    .delete()
    .eq("id", id.data)
    .eq("tutor_user_id", user.id)
    .select("id")
  if (error) {
    console.error("deleteAvailability", error.message)
    return { message: "We couldn't remove that time. Please try again." }
  }
  if (!data.length) return { message: "That time was already removed." }

  revalidateAvailability()
  return { success: true, message: "Availability removed." }
}

function revalidateAvailability() {
  revalidatePath(routes.portal.availability)
  revalidatePath(routes.portal.calendar)
  revalidatePath(routes.portal.lessons)
}
