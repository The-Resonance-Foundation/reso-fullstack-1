import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getScopedChapterIds } from "@/lib/data/scope"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Resource } from "@/types/database"

export const getStudentResourcesForTutor = cache(
  async (studentId: string): Promise<Resource[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    const { data, error } = await supabase
      .from("resources")
      .select("*, chapters(name, slug), students(first_name, last_name)")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })

    if (error) {
      console.error("getStudentResourcesForTutor", error.message)
      return []
    }

    return (data ?? []) as Resource[]
  }
)

export const getResourcesForUser = cache(async (): Promise<Resource[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()

  const { data, error } = await supabase
    .from("resources")
    .select("*, chapters(name, slug), students(first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(300)

  if (error) {
    console.error("getResourcesForUser", error.message)
    return []
  }

  return (data ?? []) as Resource[]
})

export const getChapterDocs = cache(async (): Promise<Resource[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()
  const chapterIds = await getScopedChapterIds()

  let query = supabase
    .from("resources")
    .select("*, chapters(name, slug)")
    .is("student_id", null)
    .order("created_at", { ascending: false })

  if (chapterIds) {
    if (chapterIds.length === 0) return []
    query = query.in("chapter_id", chapterIds)
  }

  const { data, error } = await query
  if (error) {
    console.error("getChapterDocs", error.message)
    return []
  }

  return (data ?? []) as Resource[]
})
