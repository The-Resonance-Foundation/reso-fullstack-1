import links from "@/content/links.json"
import siteMetadata from "@/content/site-metadata.json"

export const siteConfig = {
  ...siteMetadata,
  links,
  donation: {
    paypal: process.env.NEXT_PUBLIC_PAYPAL_URL ?? links.donation.paypal,
  },
  features: {
    authEnabled: true,
  },
} as const
