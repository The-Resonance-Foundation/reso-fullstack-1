"use client"

import { useEffect, useEffectEvent, useId } from "react"
import type { RealtimeChannel } from "@supabase/supabase-js"
import { getSupabaseOrThrow } from "@/lib/supabase/client"

/**
 * Listens for new and changed rows while the component is on screen. Members
 * only ever hear about rows they are allowed to read.
 */
export function useLiveRows<Row extends object>({
  table,
  filter,
  onInsert,
  onUpdate,
}: {
  table: "messages" | "notifications"
  /** Column and value, e.g. "conversation_id=eq.123". */
  filter?: string
  onInsert: (row: Row) => void
  onUpdate?: (row: Row) => void
}) {
  const id = useId()
  const handle = useEffectEvent((event: string, row: Row) => {
    if (event === "INSERT") onInsert(row)
    if (event === "UPDATE") onUpdate?.(row)
  })

  useEffect(() => {
    const supabase = getSupabaseOrThrow()
    let channel: RealtimeChannel | undefined
    let left = false

    async function join() {
      // Joining before the sign-in is attached counts as a visitor, who hears nothing.
      await supabase.realtime.setAuth()
      if (left) return
      // A name of its own each time: leaving a channel takes a moment, and
      // joining one that is still being left fails.
      channel = supabase
        .channel(`${table}:${id}:${Date.now()}`)
        .on<Row>("postgres_changes", { event: "*", schema: "public", table, filter }, (change) =>
          handle(change.eventType, change.new as Row)
        )
        .subscribe()
    }
    void join()

    return () => {
      left = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [table, filter, id])
}
