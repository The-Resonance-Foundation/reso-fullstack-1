import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { fetchAll } from "@/lib/data/fetch-all"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Applicant } from "@/types/database"
import { APPLICANT_TYPES } from "@/types/enums"

export const getApplicantsForReviewer = cache(async (): Promise<Applicant[]> => {
  const chapterIds = await getScopedChapterIds()
  const supabase = await getServerClientOrThrow()

  const query = supabase
    .from("applicants")
    .select("*, chapters(name, slug)")
    .in("type", APPLICANT_TYPES)
    .order("created_at", { ascending: false })
    .order("id")
  return fetchAll<Applicant>("getApplicantsForReviewer", inScope(query, chapterIds))
})

/** The member's own applications, including decided ones, which RLS hides from them. */
export const getStaffApplicationsForUser = cache(async (): Promise<Applicant[]> => {
  const user = await verifySession()
  const { data, error } = await createAdminClient()
    .from("applicants")
    .select("*, chapters(name, slug)")
    .eq("converted_user_id", user.id)
    .in("type", APPLICANT_TYPES)
    .order("created_at", { ascending: false })

  if (error) console.error("getStaffApplicationsForUser", error.message)
  return (data ?? []) as Applicant[]
})
