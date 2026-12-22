import "server-only"

import { cache } from "react"
import { verifySession } from "@/lib/auth/session"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import type { Assignment } from "@/types/database"

export const getAssignmentsForStudent = cache(
  async (studentId: string): Promise<Assignment[]> => {
    await verifySession()
    const supabase = await getServerClientOrThrow()

    const { data, error } = await supabase
      .from("assignments")
      .select("*, students(first_name, last_name)")
      .eq("student_id", studentId)
      .order("created_at", { ascending: false })
      .limit(200)

    if (error) {
      console.error("getAssignmentsForStudent", error.message)
      return []
    }

    return (data ?? []) as Assignment[]
  }
)

export const getAssignmentsForUser = cache(async (): Promise<Assignment[]> => {
  await verifySession()
  const supabase = await getServerClientOrThrow()

  const { data, error } = await supabase
    .from("assignments")
    .select("*, students(first_name, last_name)")
    .order("created_at", { ascending: false })
    .limit(300)

  if (error) {
    console.error("getAssignmentsForUser", error.message)
    return []
  }

  return (data ?? []) as Assignment[]
})
