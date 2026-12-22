import { readFile } from "node:fs/promises"
import path from "node:path"
import fontkit from "@pdf-lib/fontkit"
import { PDFDocument, PDFFont, PDFImage, PDFPage, rgb, degrees } from "pdf-lib"
import { dateKey, TIME_ZONE } from "@/lib/format/date"
import { countHours } from "@/lib/volunteer/totals"
import {
  CENTER,
  CREAM,
  FOOTER_Y,
  INK,
  NAVY,
  PAGE_H,
  PAGE_W,
  drawCentered,
  drawFrame,
  drawNote,
  drawSeal,
  drawSideTicks,
  drawTracked,
  drawWaveform,
  fitSize,
} from "@/lib/pdf/certificate-art"
import { chooseNameFont, printable, UnprintableNameError } from "@/lib/pdf/printable"

/**
 * Certificate of Volunteer Service, from the "Volunteer Certificate"
 * Claude Design template: cream landscape sheet, navy ink, corner brackets,
 * soundwave motif, serial barcode, circular note seal, and a script
 * signature block.
 */

const ASSETS = path.join(process.cwd(), "lib", "pdf", "assets")

async function loadAsset(name: string) {
  return readFile(path.join(ASSETS, name))
}

type CertificateFonts = {
  grotesk: PDFFont
  groteskSemi: PDFFont
  poppins: PDFFont
  poppinsBold: PDFFont
  script: PDFFont
}

const FOUNDATION = "The Resonance Foundation"

async function embedFonts(pdf: PDFDocument): Promise<CertificateFonts> {
  pdf.registerFontkit(fontkit)
  const [grotesk, groteskSemi, poppins, poppinsBold, script] = await Promise.all(
    [
      "SpaceGrotesk-Medium.ttf",
      "SpaceGrotesk-SemiBold.ttf",
      "Poppins-Medium.ttf",
      "Poppins-Bold.ttf",
      "MrsSaintDelafield-Regular.ttf",
    ].map(async (file) => pdf.embedFont(await loadAsset(file), { subset: true }))
  )
  return { grotesk, groteskSemi, poppins, poppinsBold, script }
}

const LONG_DATE = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: TIME_ZONE })

const MONTH = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" })

/** "JUNE 2026", or "JUNE 2026 TO AUGUST 2026". */
export function periodLabel(start: string, end: string) {
  const [from, to] = [start, end].map((date) => MONTH.format(new Date(date)).toUpperCase())
  return from === to ? from : `${from} TO ${to}`
}

function drawSerial(page: PDFPage, font: PDFFont, certificateId: string, issuedAt: string) {
  const serial = `NO. RF-${dateKey(issuedAt).slice(0, 4)}-${certificateId
    .replace(/-/g, "")
    .slice(0, 4)
    .toUpperCase()}`
  const serialSize = 7.5
  const serialWidth =
    [...serial].reduce((a, ch) => a + font.widthOfTextAtSize(ch, serialSize), 0) +
    2.25 * (serial.length - 1)
  const serialRight = PAGE_W - 43.5
  drawTracked(page, serial, {
    x: serialRight - serialWidth,
    y: PAGE_H - 39,
    size: serialSize,
    font,
    color: NAVY,
    tracking: 2.25,
    opacity: 0.75,
  })
  const barWidths = [1.5, 0.75, 2.25, 0.75, 1.5, 0.75, 2.25, 0.75, 1.5]
  let barX = serialRight - serialWidth - 7 - barWidths.reduce((a, b) => a + b + 1.5, 0)
  for (const w of barWidths) {
    page.drawRectangle({
      x: barX,
      y: PAGE_H - 41,
      width: w,
      height: 9,
      color: NAVY,
      opacity: 0.65,
    })
    barX += w + 1.5
  }
}

function drawHeader(page: PDFPage, font: PDFFont, logo: PDFImage) {
  const logoH = 84
  const logoW = (logo.width / logo.height) * logoH
  page.drawImage(logo, {
    x: CENTER - logoW / 2,
    y: PAGE_H - 42 - logoH,
    width: logoW,
    height: logoH,
  })

  drawTracked(page, "CERTIFICATE OF VOLUNTEER SERVICE", {
    centerX: CENTER,
    y: PAGE_H - 150,
    size: 12.75,
    font,
    color: NAVY,
    tracking: 5,
  })

  drawWaveform(page)
}

function drawRecipient(page: PDFPage, fonts: CertificateFonts, name: string) {
  drawTracked(page, "PROUDLY PRESENTED TO", {
    centerX: CENTER,
    y: PAGE_H - 218,
    size: 7.5,
    font: fonts.grotesk,
    color: INK,
    tracking: 2.6,
    opacity: 0.65,
  })

  const printed = chooseNameFont(name, [fonts.grotesk])
  if (!printed) throw new UnprintableNameError()
  const { font, text } = printed
  drawCentered(page, text, {
    centerX: CENTER,
    y: PAGE_H - 255,
    size: fitSize(text, font, 34.5, 560),
    font,
    color: NAVY,
  })

  // divider with diamond
  const divY = PAGE_H - 272
  page.drawLine({
    start: { x: CENTER - 120, y: divY },
    end: { x: CENTER - 8, y: divY },
    thickness: 0.75,
    color: NAVY,
    opacity: 0.35,
  })
  page.drawLine({
    start: { x: CENTER + 8, y: divY },
    end: { x: CENTER + 120, y: divY },
    thickness: 0.75,
    color: NAVY,
    opacity: 0.35,
  })
  page.drawRectangle({
    x: CENTER - 2.3,
    y: divY - 2.3,
    width: 4.6,
    height: 4.6,
    color: NAVY,
    rotate: degrees(45),
  })
}

function drawRecognition(
  page: PDFPage,
  { poppins, poppinsBold }: CertificateFonts,
  totalHours: number,
  chapterName: string | null
) {
  const hoursLabel = countHours(totalHours)
  const bodySize = 11.5
  const line1: { text: string; font: PDFFont; color: ReturnType<typeof rgb> }[] = [
    { text: "In grateful recognition of ", font: poppins, color: INK },
    { text: hoursLabel, font: poppinsBold, color: NAVY },
    { text: " of dedicated volunteer service,", font: poppins, color: INK },
  ]
  const community = chapterName && printable(chapterName, poppins)
  const line2 = community
    ? `helping bring music education and live performance to the ${community} community.`
    : "helping bring music education and live performance to communities across the region."
  const line1Width = line1.reduce(
    (a, seg) => a + seg.font.widthOfTextAtSize(seg.text, bodySize),
    0
  )
  let segX = CENTER - line1Width / 2
  for (const seg of line1) {
    page.drawText(seg.text, {
      x: segX,
      y: PAGE_H - 296,
      size: bodySize,
      font: seg.font,
      color: seg.color,
      opacity: seg.color === INK ? 0.85 : 1,
    })
    segX += seg.font.widthOfTextAtSize(seg.text, bodySize)
  }
  drawCentered(page, line2, {
    centerX: CENTER,
    y: PAGE_H - 313,
    size: fitSize(line2, poppins, bodySize, 620),
    font: poppins,
    color: INK,
    opacity: 0.85,
  })
}

function drawIssueDate(page: PDFPage, fonts: CertificateFonts, issuedAt: string) {
  const dateCx = 200
  drawCentered(page, LONG_DATE.format(new Date(issuedAt)), {
    centerX: dateCx,
    y: FOOTER_Y + 22,
    size: 11,
    font: fonts.poppins,
    color: INK,
  })
  page.drawLine({
    start: { x: dateCx - 82, y: FOOTER_Y + 14 },
    end: { x: dateCx + 82, y: FOOTER_Y + 14 },
    thickness: 0.75,
    color: INK,
    opacity: 0.4,
  })
  drawTracked(page, "DATE", {
    centerX: dateCx,
    y: FOOTER_Y,
    size: 7.5,
    font: fonts.grotesk,
    color: INK,
    tracking: 2.25,
    opacity: 0.6,
  })
}

function drawSignature(page: PDFPage, fonts: CertificateFonts, name: string, title: string) {
  const sigCx = PAGE_W - 205
  const signature = chooseNameFont(name, [fonts.script, fonts.groteskSemi])
  const typed = chooseNameFont(name.toUpperCase(), [fonts.groteskSemi])
  if (!signature || !typed) return drawSignature(page, fonts, FOUNDATION, title)

  const { font, text } = signature
  drawCentered(page, text, {
    centerX: sigCx,
    y: FOOTER_Y + 26,
    size: fitSize(text, font, font === fonts.script ? 30 : 16, 190),
    font,
    color: NAVY,
    rotate: degrees(-3),
  })
  page.drawLine({
    start: { x: sigCx - 90, y: FOOTER_Y + 14 },
    end: { x: sigCx + 90, y: FOOTER_Y + 14 },
    thickness: 0.75,
    color: INK,
    opacity: 0.4,
  })
  drawTracked(page, typed.text, {
    centerX: sigCx,
    y: FOOTER_Y + 2,
    size: 8.25,
    font: typed.font,
    color: INK,
    tracking: 1.8,
  })
  drawTracked(page, title.toUpperCase(), {
    centerX: sigCx,
    y: FOOTER_Y - 9,
    size: 7.5,
    font: fonts.grotesk,
    color: INK,
    tracking: 1.8,
    opacity: 0.6,
  })
}

export async function generateVolunteerCertificatePdf(input: {
  volunteerName: string
  chapterName: string | null
  totalHours: number
  periodStart: string
  periodEnd: string
  certificateId: string
  issuedAt: string
  approverName?: string
  approverTitle?: string
}) {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([PAGE_W, PAGE_H])
  const [fonts, logo] = await Promise.all([
    embedFonts(pdf),
    loadAsset("resonance-logo-transparent.png").then((bytes) => pdf.embedPng(bytes)),
  ])

  page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: CREAM })

  // Giant faint note watermark, slightly rotated feel via off-center placement
  drawNote(page, PAGE_W / 2 - 14, PAGE_H / 2 + 40, 7.5, 0.04)
  drawFrame(page)
  drawSideTicks(page)
  drawSerial(page, fonts.grotesk, input.certificateId, input.issuedAt)
  drawHeader(page, fonts.groteskSemi, logo)
  drawRecipient(page, fonts, input.volunteerName)
  drawRecognition(page, fonts, input.totalHours, input.chapterName)
  drawTracked(page, periodLabel(input.periodStart, input.periodEnd), {
    centerX: CENTER,
    y: PAGE_H - 336,
    size: 8.25,
    font: fonts.grotesk,
    color: NAVY,
    tracking: 2.1,
    opacity: 0.8,
  })
  drawIssueDate(page, fonts, input.issuedAt)
  drawSeal(page)
  drawSignature(
    page,
    fonts,
    input.approverName ?? FOUNDATION,
    input.approverTitle ?? "Authorized signature"
  )

  return pdf.save()
}
