import "server-only"

import { paypalRequest } from "@/lib/paypal/client"
import { readSignature } from "@/lib/paypal/signature"

/** Lets local tests post events without a PayPal account. Never on a deployment. */
const skipsVerification = () =>
  process.env.PAYPAL_SKIP_VERIFY === "true" &&
  process.env.NODE_ENV !== "production" &&
  !process.env.VERCEL_ENV

/** Asks PayPal whether it really sent this. `rawBody` must be valid JSON. */
export async function isFromPaypal(rawBody: string, headers: Headers): Promise<boolean> {
  if (skipsVerification()) return true

  const signature = readSignature(headers)
  if (!signature) return false
  const webhookId = process.env.PAYPAL_WEBHOOK_ID
  if (!webhookId) throw new Error("PAYPAL_WEBHOOK_ID is not set")

  // The event goes back exactly as it came. Re-encoding it can change how
  // accents are written, and then the signature no longer matches.
  const fields = JSON.stringify({ ...signature, webhook_id: webhookId })
  const result = await paypalRequest(
    "/v1/notifications/verify-webhook-signature",
    `${fields.slice(0, -1)},"webhook_event":${rawBody}}`
  )
  return (result as { verification_status?: string }).verification_status === "SUCCESS"
}
