import "server-only"

import { cache } from "react"
import { canViewDonations } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { getProfilesById } from "@/lib/data/profiles"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { donationFilterSchema, type DonationFilters } from "@/lib/validations/donations"
import type { Donation, DonationTotals } from "@/types/database"

async function attachRecorderNames(rows: Donation[]): Promise<Donation[]> {
  const profiles = await getProfilesById(rows.map((row) => row.recorded_by))
  return rows.map((row) => ({
    ...row,
    recorder_name: row.recorded_by
      ? (profiles.get(row.recorded_by)?.full_name ?? "Staff")
      : null,
  }))
}

export const getDonationsForAdmin = cache(
  async (filters: DonationFilters = {}): Promise<Donation[]> => {
    await verifySession()
    if (!(await canViewDonations())) return []
    const parsed = donationFilterSchema.safeParse(filters)
    if (!parsed.success) return []

    const { status, limit, offset } = parsed.data
    const supabase = await getServerClientOrThrow()
    let query = supabase
      .from("donations")
      .select("*")
      .order("donated_at", { ascending: false })
      .order("id")
      .range(offset, offset + limit - 1)
    if (status) query = query.eq("status", status)

    const { data, error } = await query
    if (error) {
      console.error("getDonationsForAdmin", error.message)
      return []
    }
    return attachRecorderNames((data ?? []) as Donation[])
  }
)

const NO_TOTALS: DonationTotals = { totalAmount: 0, completedCount: 0, last30DaysAmount: 0 }

export const getDonationTotalsForAdmin = cache(async (): Promise<DonationTotals> => {
  await verifySession()
  if (!(await canViewDonations())) return NO_TOTALS

  const supabase = await getServerClientOrThrow()
  const { data, error } = await supabase.rpc("get_donation_totals").single<{
    total_amount: number
    completed_count: number
    last_30_days_amount: number
  }>()
  if (error) {
    console.error("getDonationTotalsForAdmin", error.message)
    return NO_TOTALS
  }
  return {
    totalAmount: Number(data.total_amount),
    completedCount: Number(data.completed_count),
    last30DaysAmount: Number(data.last_30_days_amount),
  }
})
