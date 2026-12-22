"use server"

import { randomUUID } from "crypto"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { invalidForm, type ActionState } from "@/lib/actions/state"
import { runsChapter, tutorsInChapter } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { isActiveTutorOf } from "@/lib/lessons/access"
import { revalidateTutorStudentPaths } from "@/lib/portal/revalidate"
import { MAX_UPLOAD_BYTES, contentTypeOf, extensionOf, isChapterFile } from "@/lib/resources/files"
import { createAdminClient } from "@/lib/supabase/admin"
import { resourceSchema, uploadSchema } from "@/lib/validations/resources"
import { routes } from "@/lib/routes"

const BUCKET = "resources"
const UPLOAD_FAILED = "We couldn't upload the file. Please try again."

type UploadTicket =
  | { ticket: { path: string; token: string; contentType: string } }
  | { ticket: null; problem: NonNullable<ActionState> }

/**
 * Step one of sharing a file: a one-time link the browser uploads to directly,
 * because files are too big to pass through a server action. addResource
 * finishes the job.
 */
export async function startResourceUpload(formData: FormData): Promise<UploadTicket> {
  const validated = uploadSchema.safeParse({
    chapterId: formData.get("chapterId"),
    studentId: formData.get("studentId") || undefined,
    fileName: formData.get("fileName"),
    fileSize: formData.get("fileSize"),
  })
  if (!validated.success) return { ticket: null, problem: invalidForm(validated.error)! }

  const user = await verifySession()
  const { chapterId, studentId, fileName } = validated.data
  const problem = await whyNotAllowed(user.id, chapterId, studentId)
  if (problem) return { ticket: null, problem: { message: problem } }

  const { data, error } = await createAdminClient()
    .storage.from(BUCKET)
    .createSignedUploadUrl(`${chapterId}/${randomUUID()}.${extensionOf(fileName)}`)
  if (error) {
    console.error("startResourceUpload", error.message)
    return { ticket: null, problem: { message: UPLOAD_FAILED } }
  }
  return {
    ticket: { path: data.path, token: data.token, contentType: contentTypeOf(fileName)! },
  }
}

export async function addResource(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const validated = resourceSchema.safeParse({
    chapterId: formData.get("chapterId"),
    studentId: formData.get("studentId") || undefined,
    title: formData.get("title"),
    description: formData.get("description") || undefined,
    storageType: formData.get("storageType"),
    url: formData.get("url") || undefined,
    storagePath: formData.get("storagePath") || undefined,
  })
  if (!validated.success) return invalidForm(validated.error)

  const user = await verifySession()
  const { chapterId, studentId, title, description, storageType, url, storagePath } =
    validated.data
  const isUpload = storageType === "supabase"
  const problem =
    (await whyNotAllowed(user.id, chapterId, studentId)) ??
    (isUpload ? await whyUploadIsBad(storagePath!) : null)
  if (problem) return { message: problem }

  const { error } = await createAdminClient().from("resources").insert({
    chapter_id: chapterId,
    student_id: studentId ?? null,
    uploaded_by: user.id,
    title,
    description: description ?? null,
    storage_type: storageType,
    url: isUpload ? null : url,
    storage_path: isUpload ? storagePath : null,
  })
  if (error) {
    console.error("addResource", error.message)
    if (isUpload) await removeFile(storagePath!)
    return { message: "We couldn't add the resource. Please try again." }
  }

  revalidateResources(studentId)
  return { success: true, message: "Resource added." }
}

/** Whoever shared a resource can remove it, and so can the chapter's leaders. */
export async function deleteResource(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const id = z.uuid().safeParse(formData.get("id"))
  if (!id.success) return { message: "That resource could not be found." }

  const user = await verifySession()
  const admin = createAdminClient()
  const { data: resource } = await admin
    .from("resources")
    .select("chapter_id, student_id, uploaded_by, storage_path")
    .eq("id", id.data)
    .maybeSingle()
  if (!resource) return { message: "That resource was already removed." }

  const allowed =
    (resource.uploaded_by === user.id && (await tutorsInChapter(resource.chapter_id))) ||
    (await runsChapter(resource.chapter_id))
  if (!allowed) {
    return { message: "Only the person who shared this or a chapter leader can remove it." }
  }

  const { data: deleted, error } = await admin
    .from("resources")
    .delete()
    .eq("id", id.data)
    .select("id")
  if (error) {
    console.error("deleteResource", error.message)
    return { message: "We couldn't remove the resource. Please try again." }
  }
  if (deleted.length && resource.storage_path) await removeUnusedFile(resource)

  revalidateResources(resource.student_id)
  return { success: true, message: "Resource removed." }
}

/** Why this member can't share with this chapter or student. Null when they can. */
async function whyNotAllowed(userId: string, chapterId: string, studentId?: string) {
  const leads = await runsChapter(chapterId)
  if (!leads && !(await tutorsInChapter(chapterId))) {
    return "You can only share resources with a chapter you tutor in or lead."
  }
  if (!studentId) return null

  const { data: student } = await createAdminClient()
    .from("students")
    .select("id, chapter_id")
    .eq("id", studentId)
    .maybeSingle()
  if (student?.chapter_id !== chapterId) return "That student isn't in the chapter you picked."
  if (!leads && !(await isActiveTutorOf(userId, student))) {
    return "You can only share resources with your own students."
  }
  return null
}

/** Checks what really arrived in storage, not what the browser said it sent. */
async function whyUploadIsBad(path: string) {
  const admin = createAdminClient()
  const [{ data: file, error }, { data: owners }] = await Promise.all([
    admin.storage.from(BUCKET).info(path),
    admin.from("resources").select("id").eq("storage_path", path),
  ])
  if (error || !owners || owners.length) return UPLOAD_FAILED

  const isExpected =
    file.contentType === contentTypeOf(path) &&
    file.size !== undefined &&
    file.size <= MAX_UPLOAD_BYTES
  if (isExpected) return null
  await removeFile(path)
  return "That file is too large or isn't a supported kind. Choose another one."
}

/** Leaves the file alone when it isn't this chapter's or another resource still uses it. */
async function removeUnusedFile({
  storage_path: path,
  chapter_id: chapterId,
}: {
  storage_path: string
  chapter_id: string
}) {
  if (!isChapterFile(path, chapterId)) return
  const { data: users, error } = await createAdminClient()
    .from("resources")
    .select("id")
    .eq("storage_path", path)
    .limit(1)
  if (!error && !users.length) await removeFile(path)
}

async function removeFile(path: string) {
  const { error } = await createAdminClient().storage.from(BUCKET).remove([path])
  if (error) console.error("resource file not removed", path, error.message)
}

function revalidateResources(studentId?: string | null) {
  revalidatePath(routes.portal.resources)
  revalidatePath(routes.portal.admin.docs)
  if (studentId) revalidateTutorStudentPaths(studentId)
}
