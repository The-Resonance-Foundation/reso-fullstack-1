import type { Metadata, Viewport } from "next"
import { Poppins } from "next/font/google"
import { GoogleTag } from "@/components/site/google-tag"
import { siteMetadata } from "@/content"
import { Toaster } from "@/components/ui/sonner"
import { publicSiteUrl } from "@/lib/config/url"
import "./globals.css"

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-poppins",
  display: "swap",
})

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteUrl()),
  title: {
    default: siteMetadata.title,
    template: "%s | The Resonance Foundation",
  },
  description: siteMetadata.description,
  openGraph: {
    type: "website",
    siteName: "The Resonance Foundation",
    locale: "en_US",
  },
  twitter: { card: "summary_large_image" },
}

export const viewport: Viewport = { themeColor: "#2e3a68" }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={poppins.variable} data-scroll-behavior="smooth">
      <body className="min-h-screen antialiased">
        {children}
        <Toaster />
        <GoogleTag />
      </body>
    </html>
  )
}
