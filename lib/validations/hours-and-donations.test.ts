import { describe, expect, it } from "vitest"
import { manualDonationSchema } from "@/lib/validations/donations"
import {
  approveVolunteerHoursSchema,
  rejectVolunteerHoursSchema,
  volunteerHourSchema,
} from "@/lib/validations/volunteer-hours"

const id = "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db"

describe("manualDonationSchema", () => {
  const gift = { amount: "19.99", currency: " usd ", donatedAt: "2026-06-01", payerEmail: "" }
  const accepts = (changes: object) => manualDonationSchema.safeParse({ ...gift, ...changes }).success

  it("tidies what was typed", () => {
    expect(manualDonationSchema.parse(gift)).toMatchObject({ amount: 19.99, currency: "USD" })
  })

  it("keeps amounts to whole cents", () => {
    for (const amount of ["0.01", "1.15", "999999.99"]) expect(accepts({ amount })).toBe(true)
    for (const amount of ["0", "-5", "10.005", "ten", ""]) expect(accepts({ amount })).toBe(false)
  })

  it("wants a currency code and a working email", () => {
    expect(accepts({ currency: "$$$" })).toBe(false)
    expect(accepts({ payerEmail: "dana@" })).toBe(false)
  })
})

describe("volunteer hour schemas", () => {
  const entry = { chapterId: "org", category: "teaching", hours: "1.25", activityDate: "2026-06-01" }

  it("takes quarter hours up to a full day", () => {
    const accepts = (hours: string) => volunteerHourSchema.safeParse({ ...entry, hours }).success
    expect(["0.25", "1.25", "24"].every(accepts)).toBe(true)
    expect(["0", "0.1", "24.25", ""].some(accepts)).toBe(false)
  })

  it("needs a reason to reject and an entry to approve", () => {
    expect(rejectVolunteerHoursSchema.safeParse({ hourId: id, reason: "  " }).success).toBe(false)
    expect(rejectVolunteerHoursSchema.safeParse({ hourId: id }).success).toBe(false)
    expect(approveVolunteerHoursSchema.safeParse({ hourIds: [], totalHours: "2" }).success).toBe(false)
  })
})
