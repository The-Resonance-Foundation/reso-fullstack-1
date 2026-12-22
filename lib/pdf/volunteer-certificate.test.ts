import { describe, expect, it } from "vitest"
import { chooseNameFont, printable, UnprintableNameError } from "@/lib/pdf/printable"
import { generateVolunteerCertificatePdf, periodLabel } from "@/lib/pdf/volunteer-certificate"

const fontWith = (letters: string) => ({
  getCharacterSet: () => [...letters].map((char) => char.codePointAt(0)!),
})

const certificate = (volunteerName: string, approverName?: string) =>
  generateVolunteerCertificatePdf({
    volunteerName,
    chapterName: "Peña Łódź",
    totalHours: 1.25,
    periodStart: "2026-06-01",
    periodEnd: "2026-08-15",
    certificateId: "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db",
    issuedAt: "2026-08-20T17:00:00Z",
    approverName,
  })

describe("printable", () => {
  it("swaps accents the font lacks and drops other letters", () => {
    expect(printable("Zoë 李伟", fontWith("Zoe "))).toBe("Zoe")
    expect(printable("Zoë", fontWith("Zoë"))).toBe("Zoë")
  })

  it("prefers a font that has the whole name", () => {
    const plain = fontWith("Zoe")
    const accented = fontWith("Zoë")
    expect(chooseNameFont("Zoë", [plain, accented])).toEqual({ font: accented, text: "Zoë" })
    expect(chooseNameFont("李伟", [plain, accented])).toBeNull()
  })
})

describe("volunteer certificate", () => {
  it.each(["Nguyễn Thị Ánh", "Łukasz Żółć", "Ansh अंश", "Li Wei 李伟", "Maya 🎻 Cruz", "O’Brien ".repeat(20)])(
    "prints %s",
    async (name) => {
      expect((await certificate(name, name)).length).toBeGreaterThan(1000)
    }
  )

  it("says so when no letter of the name can be printed", async () => {
    await expect(certificate("李伟")).rejects.toThrow(UnprintableNameError)
    await expect(certificate("अंश पाठक")).rejects.toThrow(UnprintableNameError)
  })

  it("still signs when only the reviewer's name can't be printed", async () => {
    expect((await certificate("Maya Cruz", "李伟")).length).toBeGreaterThan(1000)
  })

  it("names the period", () => {
    expect(periodLabel("2026-06-01", "2026-06-30")).toBe("JUNE 2026")
    expect(periodLabel("2026-06-01", "2026-08-15")).toBe("JUNE 2026 TO AUGUST 2026")
  })
})
