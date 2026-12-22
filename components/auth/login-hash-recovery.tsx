"use client"

import { useEffect } from "react"

/** Older invites could land on /login with their tokens in the hash; /auth/confirm reads those. */
export function LoginHashRecovery() {
  useEffect(() => {
    const { hash } = window.location
    if (hash.includes("access_token=")) window.location.replace(`/auth/confirm${hash}`)
  }, [])

  return null
}
