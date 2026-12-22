import "server-only"

import { paypalRequest } from "@/lib/paypal/client"
import { readPayer, type PaypalPayer } from "@/lib/paypal/parse-donation-event"

/**
 * Capture events usually leave out who paid, so ask for the order. A gift is
 * worth recording without a name, so any failure here is only logged.
 */
export async function fetchPaypalPayer(orderId: string): Promise<PaypalPayer | null> {
  try {
    const order = await paypalRequest(`/v2/checkout/orders/${encodeURIComponent(orderId)}`)
    return readPayer((order as { payer?: Parameters<typeof readPayer>[0] }).payer)
  } catch (error) {
    console.error("PayPal payer lookup failed", error)
    return null
  }
}
