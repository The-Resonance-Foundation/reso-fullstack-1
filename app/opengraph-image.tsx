import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { ImageResponse } from "next/og"
import { siteMetadata } from "@/content"

export const alt = `The Resonance Foundation. ${siteMetadata.tagline}.`
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

const NAVY = "#1c2447"
const GOLD = "#f4b942"

const font = (file: string) => readFile(join(process.cwd(), "lib/pdf/assets", file))

/** The preview card shown when a link to the site is shared. */
export default async function OpenGraphImage() {
  const [regular, bold] = await Promise.all([
    font("Poppins-Regular.ttf"),
    font("Poppins-Bold.ttf"),
  ])

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: NAVY,
          color: GOLD,
          borderBottom: `16px solid ${GOLD}`,
          fontFamily: "Poppins",
        }}
      >
        <svg width="150" height="192" viewBox="0 0 150 192">
          <circle cx="46" cy="150" r="30" fill="none" stroke={GOLD} strokeWidth="20" />
          <path d="M66 150 V2 C98 5 124 17 146 36 L131 51 C117 39 102 31 86 26 V150 Z" fill={GOLD} />
        </svg>
        <div style={{ marginTop: 48, fontSize: 68, fontWeight: 700, color: "#ffffff" }}>
          The Resonance Foundation
        </div>
        <div style={{ marginTop: 12, fontSize: 36 }}>{siteMetadata.tagline}</div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Poppins", data: regular, weight: 400 },
        { name: "Poppins", data: bold, weight: 700 },
      ],
    }
  )
}
