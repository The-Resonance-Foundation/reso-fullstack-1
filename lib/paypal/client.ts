import "server-only"

const LIVE_API = "https://api-m.paypal.com"
const SANDBOX_API = "https://api-m.sandbox.paypal.com"
const TIMEOUT_MS = 10_000

function apiBase() {
  const configured = process.env.PAYPAL_API_BASE
  if (configured) return configured.replace(/\/$/, "")
  if (process.env.NODE_ENV !== "production") return SANDBOX_API
  console.error("PAYPAL_API_BASE is not set, using the live PayPal API")
  return LIVE_API
}

async function accessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET
  if (!clientId || !clientSecret) throw new Error("PayPal credentials are not set")

  const response = await fetch(`${apiBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`PayPal sign-in failed with ${response.status}`)
  const { access_token } = (await response.json()) as { access_token: string }
  return access_token
}

/** Calls the PayPal API as the foundation and returns the JSON. Throws on failure. */
export async function paypalRequest(path: string, body?: string): Promise<unknown> {
  const response = await fetch(`${apiBase()}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
    },
    body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`PayPal ${path} failed with ${response.status}`)
  return response.json()
}
