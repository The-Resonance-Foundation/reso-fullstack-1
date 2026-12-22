import "server-only"

import { cache } from "react"
import { verifySession, getUserRoles } from "@/lib/auth/session"
import { fetchAll } from "@/lib/data/fetch-all"
import { getProfilesById } from "@/lib/data/profiles"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { uncoveredHours } from "@/lib/volunteer/coverage"
import { hourReviewScope, withinReviewScope } from "@/lib/volunteer/review-scope"
import type { Certificate, VolunteerHour } from "@/types/database"

export const getVolunteerHoursForUser = cache(async (): Promise<VolunteerHour[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("volunteer_hours")
    .select("*, chapters(name, slug)")
    .eq("user_id", user.id)
    .order("activity_date", { ascending: false })
  if (error) {
    console.error("getVolunteerHoursForUser", error.message)
    return []
  }
  return (data ?? []) as VolunteerHour[]
})

/** Hours waiting for this reviewer. Their own are left for someone else. */
export const getPendingVolunteerHoursForReviewer = cache(
  async (): Promise<VolunteerHour[]> => {
    const user = await verifySession()
    const scope = hourReviewScope(await getUserRoles())
    if (!scope.length) return []

    const { data, error } = await withinReviewScope(
      createAdminClient()
        .from("volunteer_hours")
        .select("*, chapters(name, slug)")
        .eq("status", "pending")
        .neq("user_id", user.id),
      scope
    ).order("activity_date", { ascending: false })
    if (error) {
      console.error("getPendingVolunteerHoursForReviewer", error.message)
      return []
    }
    const rows = data as VolunteerHour[]
    const names = await getProfilesById(rows.map((row) => row.user_id))
    return rows.map((row) => ({
      ...row,
      profiles: { full_name: names.get(row.user_id)?.full_name ?? "Volunteer" },
    }))
  }
)

export type MissingCertificate = {
  userId: string
  chapterId: string | null
  volunteerName: string
  chapterName: string | null
}

/** Volunteers with approved hours whose certificate was never finished. */
export const getMissingCertificatesForReviewer = cache(
  async (): Promise<MissingCertificate[]> => {
    const user = await verifySession()
    const scope = hourReviewScope(await getUserRoles())
    if (!scope.length) return []

    const admin = createAdminClient()
    const [approved, certificates] = await Promise.all([
      fetchAll<VolunteerHour>(
        "approved hours",
        withinReviewScope(
          admin
            .from("volunteer_hours")
            .select("id, user_id, chapter_id, chapters(name)")
            .eq("status", "approved")
            .neq("user_id", user.id),
          scope
        ).order("id")
      ),
      fetchAll<Certificate>(
        "finished certificates",
        withinReviewScope(
          admin
            .from("certificates")
            .select("id, source_hour_ids")
            .not("storage_path", "is", null),
          scope
        ).order("id")
      ),
    ])

    const missing = new Map(
      uncoveredHours(approved, certificates).map((hour) => [
        `${hour.user_id}:${hour.chapter_id}`,
        hour,
      ])
    )
    const names = await getProfilesById([...missing.values()].map((hour) => hour.user_id))
    return [...missing.values()].map((hour) => ({
      userId: hour.user_id,
      chapterId: hour.chapter_id,
      volunteerName: names.get(hour.user_id)?.full_name ?? "Volunteer",
      chapterName: hour.chapters?.name ?? null,
    }))
  }
)

export const getCertificatesForUser = cache(async (): Promise<Certificate[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("certificates")
    .select("*, chapters(name, slug)")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false })
  if (error) {
    console.error("getCertificatesForUser", error.message)
    return []
  }
  return (data ?? []) as Certificate[]
})
