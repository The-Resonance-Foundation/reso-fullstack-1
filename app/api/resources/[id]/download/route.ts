import { NextResponse } from "next/server"
import { verifySession } from "@/lib/auth/session"
import { downloadName, isChapterFile } from "@/lib/resources/files"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"

const LINK_SECONDS = 60
const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
}

const notFound = () =>
  NextResponse.json({ error: "File not found." }, { status: 404, headers: HEADERS })

/** Sends a member to a one-minute download link for a file they may see. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await verifySession()

  // Read with the member's own access: finding the row is the permission check.
  const supabase = await getServerClientOrThrow()
  const { data: resource } = await supabase
    .from("resources")
    .select("title, storage_path, chapter_id")
    .eq("id", id)
    .maybeSingle()
  if (!resource?.storage_path || !isChapterFile(resource.storage_path, resource.chapter_id)) {
    return notFound()
  }

  // A download name makes storage send the file as an attachment.
  const { data, error } = await createAdminClient()
    .storage.from("resources")
    .createSignedUrl(resource.storage_path, LINK_SECONDS, {
      download: downloadName(resource.title, resource.storage_path),
    })
  if (error) {
    console.error("resource download", error.message)
    return notFound()
  }
  return NextResponse.redirect(data.signedUrl, { status: 302, headers: HEADERS })
}
