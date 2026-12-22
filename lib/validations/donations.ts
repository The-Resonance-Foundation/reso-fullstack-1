import { z } from "zod"
import { toCents } from "@/lib/donations/money"
import { pastDate } from "@/lib/validations/past-date"
import { DONATION_STATUSES } from "@/types/enums"

const optionalText = (max: number, error: string) =>
  z.string().trim().max(max, { error }).optional()

export const manualDonationSchema = z.object({
  amount: z.coerce
    .number({ error: "Enter the amount." })
    .positive({ error: "Enter an amount above zero." })
    .max(1_000_000, { error: "Enter an amount up to 1,000,000." })
    .refine((value) => Math.abs(toCents(value) - value * 100) < 1e-6, {
      error: "Use at most two decimal places.",
    }),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, { error: "Use the three-letter code, like USD." })
    .default("USD"),
  donatedAt: pastDate,
  payerName: optionalText(200, "Keep the name under 200 characters."),
  payerEmail: z
    .email({ error: "Check the email address." })
    .or(z.literal(""))
    .optional(),
  notes: optionalText(2000, "Keep the notes under 2,000 characters."),
})

export const donationFilterSchema = z.object({
  status: z.enum(DONATION_STATUSES).optional(),
  limit: z.number().int().min(1).max(200).default(50),
  offset: z.number().int().min(0).default(0),
})

export type DonationFilters = z.input<typeof donationFilterSchema>
