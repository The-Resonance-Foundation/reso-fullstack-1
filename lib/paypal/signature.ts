function isPaypalUrl(value: string) {
  if (!URL.canParse(value)) return false
  const { protocol, hostname } = new URL(value)
  return protocol === "https:" && (hostname === "paypal.com" || hostname.endsWith(".paypal.com"))
}

/** The signature PayPal puts in the headers, or null when it can't be theirs. */
export function readSignature(headers: Headers) {
  const signature = {
    transmission_id: headers.get("paypal-transmission-id"),
    transmission_time: headers.get("paypal-transmission-time"),
    transmission_sig: headers.get("paypal-transmission-sig"),
    cert_url: headers.get("paypal-cert-url"),
    auth_algo: headers.get("paypal-auth-algo"),
  }
  if (Object.values(signature).some((value) => !value)) return null
  return isPaypalUrl(signature.cert_url!) ? signature : null
}
