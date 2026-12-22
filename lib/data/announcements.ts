import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Announcement } from "@/types/database"

export const getAnnouncementsForUser = cache(async (): Promise<Announcement[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase
    .from("announcements")
    .select("*, chapters(name, slug)")
    .order("published_at", { ascending: false })
    .limit(50)
  if (error) {
    console.error("getAnnouncementsForUser", error.message)
    return []
  }
  return (data ?? []) as Announcement[]
})
