import { z } from "zod"
import type { AuditAction, DonationStatus } from "@/types/enums"

/** What each PayPal event we act on means for the donation. */
const EVENTS = {
  "PAYMENT.CAPTURE.COMPLETED": { status: "completed", auditAction: "donation_received" },
  "PAYMENT.CAPTURE.REFUNDED": { status: "refunded", auditAction: "donation_refunded" },
  "PAYMENT.CAPTURE.REVERSED": { status: "reversed", auditAction: "donation_reversed" },
} as const satisfies Record<string, { status: DonationStatus; auditAction: AuditAction }>

type EventType = keyof typeof EVENTS

export const isPaypalDonationEventType = (value: string): value is EventType =>
  Object.hasOwn(EVENTS, value)

const money = z.object({
  currency_code: z.string().regex(/^[A-Z]{3}$/),
  value: z.string().transform(Number).pipe(z.number().min(0)),
})

const eventSchema = z.object({
  id: z.string().min(1),
  event_type: z.string().refine(isPaypalDonationEventType),
  resource_type: z.string().optional(),
  resource: z.looseObject({
    id: z.string().min(1),
    amount: money.refine(({ value }) => value > 0),
    create_time: z.iso.datetime({ offset: true }),
    links: z.array(z.object({ rel: z.string(), href: z.string() })).default([]),
    payer: z
      .object({
        email_address: z.string().optional(),
        name: z
          .object({ given_name: z.string().optional(), surname: z.string().optional() })
          .optional(),
      })
      .optional(),
    supplementary_data: z
      .object({ related_ids: z.object({ order_id: z.string().optional() }).optional() })
      .optional(),
    seller_receivable_breakdown: z
      .object({ net_amount: money.optional(), paypal_fee: money.optional() })
      .optional(),
    seller_payable_breakdown: z.object({ total_refunded_amount: money.optional() }).optional(),
  }),
})

type PaypalResource = z.infer<typeof eventSchema>["resource"]

type EventBase = {
  eventId: string
  eventType: EventType
  auditAction: AuditAction
  captureId: string
  amount: number
  currency: string
  /** When the gift or refund was made. */
  occurredAt: string
}

export type PaypalPayer = { payerEmail: string | null; payerName: string | null }

export type PaypalCapture = EventBase &
  PaypalPayer & {
    status: "completed"
    netAmount: number
    feeAmount: number | null
    orderId: string | null
    rawPayload: Record<string, unknown>
  }

export type PaypalRefund = EventBase & {
  status: "refunded" | "reversed"
  refundId: string
  /** Everything given back on this gift so far, this refund included. */
  totalRefunded: number
}

export type PaypalDonationEvent = PaypalCapture | PaypalRefund

export function readPayer(payer: PaypalResource["payer"]): PaypalPayer {
  const name = [payer?.name?.given_name, payer?.name?.surname].filter(Boolean).join(" ")
  return { payerEmail: payer?.email_address ?? null, payerName: name || null }
}

/**
 * A refund or reversal arrives as a refund with its own id. The gift it
 * belongs to is only named in the "up" link: .../v2/payments/captures/{id}
 */
function refundedCaptureId(resource: PaypalResource, resourceType?: string) {
  const parent = resource.links.find((link) => link.rel === "up")?.href
  const linked = parent?.match(/\/captures?\/([^/?#]+)/)?.[1]
  return linked ?? (resourceType === "capture" ? resource.id : null)
}

/** Returns null when the event isn't one of ours or can't be understood. */
export function parsePaypalDonationEvent(input: unknown): PaypalDonationEvent | null {
  const result = eventSchema.safeParse(input)
  if (!result.success) return null

  const { id, event_type, resource, resource_type } = result.data
  const { status, auditAction } = EVENTS[event_type]
  const base = {
    eventId: id,
    eventType: event_type,
    auditAction,
    amount: resource.amount.value,
    currency: resource.amount.currency_code,
    occurredAt: resource.create_time,
  }

  if (status === "completed") {
    const breakdown = resource.seller_receivable_breakdown
    return {
      ...base,
      ...readPayer(resource.payer),
      status,
      captureId: resource.id,
      netAmount: breakdown?.net_amount?.value ?? base.amount,
      feeAmount: breakdown?.paypal_fee?.value ?? null,
      orderId: resource.supplementary_data?.related_ids?.order_id ?? null,
      rawPayload: (input as { resource: Record<string, unknown> }).resource,
    }
  }

  const captureId = refundedCaptureId(resource, resource_type)
  if (!captureId) return null
  return {
    ...base,
    status,
    captureId,
    refundId: resource.id,
    totalRefunded:
      resource.seller_payable_breakdown?.total_refunded_amount?.value ?? base.amount,
  }
}
