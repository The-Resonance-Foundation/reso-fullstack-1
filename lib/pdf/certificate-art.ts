import { PDFFont, PDFPage, rgb } from "pdf-lib"

/** Page layout, colors and the drawn decorations of the volunteer certificate. */

export const NAVY = rgb(42 / 255, 57 / 255, 123 / 255)
export const INK = rgb(59 / 255, 52 / 255, 54 / 255)
export const CREAM = rgb(253 / 255, 252 / 255, 249 / 255)
export const PAGE_W = 792
export const PAGE_H = 612

/** pdf-lib has no letter-spacing, so draw glyph by glyph. */
export function drawTracked(
  page: PDFPage,
  text: string,
  opts: {
    y: number
    size: number
    font: PDFFont
    color: ReturnType<typeof rgb>
    tracking: number
    centerX?: number
    x?: number
    opacity?: number
  }
) {
  const { y, size, font, color, tracking, opacity } = opts
  const widths = [...text].map((ch) => font.widthOfTextAtSize(ch, size))
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (widths.length - 1)
  let x = opts.centerX !== undefined ? opts.centerX - total / 2 : (opts.x ?? 0)
  ;[...text].forEach((ch, i) => {
    page.drawText(ch, { x, y, size, font, color, opacity })
    x += widths[i] + tracking
  })
  return total
}

/** The design's symmetric soundwave (49 bars). */
const WAVE_BASE = [
  8, 14, 10, 22, 16, 30, 24, 40, 32, 52, 44, 64, 38, 28, 46, 58, 36, 20, 30, 44,
  26, 16, 22, 12, 8,
]

const WAVE = [...WAVE_BASE, ...[...WAVE_BASE].reverse().slice(1)]

const TICKS = [10, 16, 10, 22, 10, 16, 10, 10, 16, 10, 22, 10, 16, 10]

/** Simple eighth-note glyph built from primitives (head, stem, flag). */
export function drawNote(
  page: PDFPage,
  cx: number,
  cy: number,
  scale: number,
  opacity: number
) {
  // note head (tilted ellipse approximated by a rotated-ish ellipse)
  page.drawEllipse({
    x: cx - 4 * scale,
    y: cy - 10 * scale,
    xScale: 5.2 * scale,
    yScale: 3.8 * scale,
    color: NAVY,
    opacity,
  })
  // stem
  page.drawRectangle({
    x: cx + 0.2 * scale,
    y: cy - 10 * scale,
    width: 1.4 * scale,
    height: 22 * scale,
    color: NAVY,
    opacity,
  })
  // flag
  page.drawSvgPath(`M0 0 C ${5 * scale} ${2 * scale}, ${8 * scale} ${6 * scale}, ${6.5 * scale} ${12 * scale} C ${5.5 * scale} ${8 * scale}, ${3 * scale} ${5.5 * scale}, 0 ${4.5 * scale} Z`, {
    x: cx + 1.6 * scale,
    y: cy + 12 * scale,
    color: NAVY,
    opacity,
  })
}

export const CENTER = PAGE_W / 2
export const FOOTER_Y = 78

/** The largest size up to `size` that keeps the text within `maxWidth`. */
export const fitSize = (text: string, font: PDFFont, size: number, maxWidth: number) =>
  Math.min(size, (size * maxWidth) / font.widthOfTextAtSize(text, size))

export function drawCentered(
  page: PDFPage,
  text: string,
  { centerX, ...style }: Omit<NonNullable<Parameters<PDFPage["drawText"]>[1]>, "x"> & {
    centerX: number
    font: PDFFont
    size: number
  }
) {
  page.drawText(text, {
    ...style,
    x: centerX - style.font.widthOfTextAtSize(text, style.size) / 2,
  })
}

export function drawFrame(page: PDFPage) {
  page.drawRectangle({
    x: 22.5,
    y: 22.5,
    width: PAGE_W - 45,
    height: PAGE_H - 45,
    borderColor: NAVY,
    borderWidth: 0.75,
    borderOpacity: 0.28,
  })
  const bracket = 19.5
  const bi = 15.75
  const bw = 1.5
  for (const [cx, cy, dx, dy] of [
    [bi, PAGE_H - bi, 1, -1],
    [PAGE_W - bi, PAGE_H - bi, -1, -1],
    [bi, bi, 1, 1],
    [PAGE_W - bi, bi, -1, 1],
  ] as const) {
    page.drawLine({
      start: { x: cx, y: cy },
      end: { x: cx + dx * bracket, y: cy },
      thickness: bw,
      color: NAVY,
    })
    page.drawLine({
      start: { x: cx, y: cy },
      end: { x: cx, y: cy + dy * bracket },
      thickness: bw,
      color: NAVY,
    })
  }
}

export function drawSideTicks(page: PDFPage) {
  const tickGap = 8.25
  const ticksHeight = (TICKS.length - 1) * tickGap
  TICKS.forEach((w, i) => {
    const y = PAGE_H / 2 + ticksHeight / 2 - i * tickGap
    page.drawLine({
      start: { x: 33, y },
      end: { x: 33 + w * 0.75, y },
      thickness: 0.75,
      color: NAVY,
      opacity: 0.4,
    })
    page.drawLine({
      start: { x: PAGE_W - 33 - w * 0.75, y },
      end: { x: PAGE_W - 33, y },
      thickness: 0.75,
      color: NAVY,
      opacity: 0.4,
    })
  })
}

export function drawSeal(page: PDFPage) {
  const sealR = 35
  const sealY = FOOTER_Y + 26
  page.drawCircle({
    x: CENTER,
    y: sealY,
    size: sealR,
    borderColor: NAVY,
    borderWidth: 1.1,
    color: NAVY,
    opacity: 0.03,
    borderOpacity: 1,
  })
  page.drawCircle({
    x: CENTER,
    y: sealY,
    size: sealR - 4.5,
    borderColor: NAVY,
    borderWidth: 0.75,
    borderOpacity: 0.5,
    borderDashArray: [2, 2.4],
  })
  drawNote(page, CENTER, sealY - 2, 1.5, 1)
}

export function drawWaveform(page: PDFPage) {
  const waveW = WAVE.length * 2.25 + (WAVE.length - 1) * 2.25
  let waveX = CENTER - waveW / 2
  const waveMid = PAGE_H - 183
  WAVE.forEach((h) => {
    const barH = h * 0.62
    page.drawRectangle({
      x: waveX,
      y: waveMid - barH / 2,
      width: 2.25,
      height: barH,
      color: NAVY,
      opacity: +(0.3 + (h / 64) * 0.7).toFixed(2),
    })
    waveX += 4.5
  })
}
