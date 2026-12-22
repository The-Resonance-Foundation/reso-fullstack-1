import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { PracticeLog } from "@/types/database"

export const getPracticeLogsForStudent = cache(
  async (studentId: string): Promise<PracticeLog[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    const { data, error } = await supabase
      .from("practice_logs")
      .select("*, students(first_name, last_name)")
      .eq("student_id", studentId)
      .order("practiced_on", { ascending: false })
      .limit(20)

    if (error) {
      console.error("getPracticeLogsForStudent", error.message)
      return []
    }

    return (data ?? []) as PracticeLog[]
  }
)

/** Practice of the parent's own students, even when they also run a chapter. */
export const getPracticeLogsForParent = cache(async (): Promise<PracticeLog[]> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()

  const { data, error } = await supabase
    .from("practice_logs")
    .select("*, students!inner(first_name, last_name)")
    .eq("students.parent_user_id", user.id)
    .order("practiced_on", { ascending: false })
    .limit(300)

  if (error) {
    console.error("getPracticeLogsForParent", error.message)
    return []
  }

  return (data ?? []) as PracticeLog[]
})
