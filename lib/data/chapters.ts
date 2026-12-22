import "server-only"

import { cache } from "react"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { getScopedChapterIds } from "@/lib/data/scope"
import { createServerClient, getServerClientOrThrow } from "@/lib/supabase/server"
import type { Chapter } from "@/types/database"

export const getActiveChapters = cache(async (): Promise<Chapter[]> => {
  const supabase = await createServerClient()
  if (!supabase) return []

  const { data, error } = await supabase
    .from("chapters")
    .select("*")
    .eq("status", "active")
    .order("name")

  if (error) {
    console.error("getActiveChapters", error.message)
    return []
  }

  return data ?? []
})

export const getVolunteerChapterOptions = cache(async () => {
  const roles = await getUserRoles()
  const seen = new Set<string>()
  const options = roles
    .filter((r) => ["tutor", "volunteer"].includes(r.role) && r.chapter_id)
    .flatMap((r) => {
      if (!r.chapter_id || seen.has(r.chapter_id)) return []
      seen.add(r.chapter_id)
      return [{ id: r.chapter_id, name: r.chapters?.name ?? "Chapter" }]
    })
  // Organization-wide roles log hours for no chapter; the submit action reads
  // "org" as that.
  if (roles.some((r) => r.chapter_id === null)) {
    options.push({ id: "org", name: "Corporate (organization-wide)" })
  }
  return options
})

export const getAllChapters = cache(async (): Promise<Chapter[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("chapters")
    .select("*")
    .order("name")

  if (error) {
    console.error("getAllChapters", error.message)
    return []
  }

  return data ?? []
})

/** Chapters the viewer runs: every chapter for organization admins. */
export const getManagedChapters = cache(async (): Promise<Chapter[]> => {
  const [chapterIds, chapters] = await Promise.all([getScopedChapterIds(), getAllChapters()])
  return chapterIds ? chapters.filter(({ id }) => chapterIds.includes(id)) : chapters
})
