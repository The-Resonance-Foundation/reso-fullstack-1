import "server-only"

import { createAdminClient } from "@/lib/supabase/admin"
import type { Profile } from "@/types/database"

const IDS_PER_QUERY = 100

/**
 * Names and emails by user id. Members can't read each other's profiles, so
 * call this only for people the viewer already deals with.
 */
export async function getProfilesById(ids: (string | null)[]) {
  const wanted = [...new Set(ids.filter((id) => id !== null))]
  const admin = createAdminClient()
  const found = new Map<string, Pick<Profile, "id" | "full_name" | "email">>()

  for (let i = 0; i < wanted.length; i += IDS_PER_QUERY) {
    const { data, error } = await admin
      .from("profiles")
      .select("id, full_name, email")
      .in("id", wanted.slice(i, i + IDS_PER_QUERY))
    if (error) console.error("getProfilesById", error.message)
    for (const profile of data ?? []) found.set(profile.id, profile)
  }
  return found
}
