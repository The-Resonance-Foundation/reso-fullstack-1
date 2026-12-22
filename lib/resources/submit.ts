"use client"

import { addResource, startResourceUpload } from "@/app/actions/resources"
import type { ActionState } from "@/lib/actions/state"
import { getSupabaseOrThrow } from "@/lib/supabase/client"

/** The add-resource form's action: uploads the chosen file, if any, then saves. */
export async function submitResource(
  prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const file = formData.get("file")
  if (formData.get("storageType") !== "supabase" || !(file instanceof File)) {
    return addResource(prev, formData)
  }

  // The file itself goes to storage; the server only hears its name and size.
  formData.delete("file")
  formData.set("fileName", file.name)
  formData.set("fileSize", String(file.size))
  const started = await startResourceUpload(formData)
  if (!started.ticket) return started.problem

  const { path, token, contentType } = started.ticket
  const { error } = await getSupabaseOrThrow()
    .storage.from("resources")
    .uploadToSignedUrl(path, token, new Blob([file], { type: contentType }))
  if (error) {
    console.error("resource upload", error.message)
    return { message: "The file didn't upload. Try again, or share it as a PDF or a link instead." }
  }

  formData.set("storagePath", path)
  return addResource(prev, formData)
}
