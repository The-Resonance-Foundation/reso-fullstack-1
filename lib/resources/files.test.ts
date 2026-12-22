import { describe, expect, it } from "vitest"
import { contentTypeOf, downloadName, isUploadPath } from "./files"

const chapter = "f31ac17b-8f3c-4c1f-9ecb-ef5d3ccc87db"
const other = "11111111-8f3c-4c1f-9ecb-ef5d3ccc87db"
const file = "0e008ae4-de87-4e60-a539-e7a7ccb12fb2"

describe("shared files", () => {
  it("allows sheet music and refuses anything a browser would run", () => {
    expect(contentTypeOf("Etude 3.PDF")).toBe("application/pdf")
    expect(contentTypeOf("score.mxl")).toBe("application/vnd.recordare.musicxml")
    for (const name of ["page.html", "logo.svg", "run.exe", "pdf.", "constructor", ""]) {
      expect(contentTypeOf(name)).toBeUndefined()
    }
  })

  it("accepts only paths handed out for the same chapter", () => {
    expect(isUploadPath(`${chapter}/${file}.pdf`, chapter)).toBe(true)
    expect(isUploadPath(`${other}/${file}.pdf`, chapter)).toBe(false)
    expect(isUploadPath(`${chapter}/../${other}/${file}.pdf`, chapter)).toBe(false)
    expect(isUploadPath(`${chapter}/${file}.html`, chapter)).toBe(false)
    expect(isUploadPath("", chapter)).toBe(false)
  })

  it("names downloads after the resource", () => {
    expect(downloadName("Étude 3: slow", `${chapter}/${file}.pdf`)).toBe("Etude 3 slow.pdf")
    expect(downloadName("練習", `${chapter}/${file}.mp3`)).toBe("resource.mp3")
  })
})
