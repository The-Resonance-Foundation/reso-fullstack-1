import "server-only"

import { redirect } from "next/navigation"
import { cache } from "react"
import { createServerClient, getServerClientOrThrow } from "@/lib/supabase/server"
import type { Chapter, Profile, UserRole } from "@/types/database"
import type { AppRole } from "@/types/enums"

export type SessionUser = {
  id: string
  email?: string
}

type UserRoleWithChapter = UserRole & {
  chapters: Pick<Chapter, "name" | "slug"> | null
}

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const supabase = await createServerClient()
  if (!supabase) return null

  // getClaims verifies the access token's ES256 signature locally against the
  // project's cached JWKS, so identity costs no network round trip. It still
  // refreshes an expired session first, and forging a token is not possible
  // without the private key. Row access stays enforced by RLS regardless.
  const { data, error } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!error && claims?.sub) {
    return { id: claims.sub, email: typeof claims.email === "string" ? claims.email : undefined }
  }

  // Keys unavailable or verification failed: ask the auth server directly
  // rather than letting anyone through.
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  return { id: user.id, email: user.email }
})

export const verifySession = cache(async (): Promise<SessionUser> => {
  const user = await getSession()
  if (!user) redirect("/login")
  return user
})

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getSession()
  if (!user) return null

  const supabase = await getServerClientOrThrow()
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle()

  return data
})

export const getUserRoles = cache(async (): Promise<UserRoleWithChapter[]> => {
  const user = await getSession()
  if (!user) return []

  const supabase = await getServerClientOrThrow()
  const { data } = await supabase
    .from("user_roles")
    .select("*, chapters(name, slug)")
    .eq("user_id", user.id)
    .eq("status", "active")

  return (data ?? []) as UserRoleWithChapter[]
})

export async function getActiveRoleNames(): Promise<AppRole[]> {
  return (await getUserRoles()).map((held) => held.role)
}
