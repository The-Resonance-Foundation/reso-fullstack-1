import { describe, expect, it } from "vitest"
import { toCsv } from "./csv"

const row = (...cells: Parameters<typeof toCsv>[1][number]) =>
  toCsv(["h"], [cells]).slice("\uFEFFh\r\n".length)

describe("toCsv", () => {
  it("starts with the UTF-8 mark", () => {
    expect(toCsv(["Name"], [["Zoë"]])).toBe("\uFEFFName\r\nZoë\r\n")
  })

  it("quotes commas, quotes and line breaks", () => {
    expect(row('Say "hi"', "a,b", "one\ntwo")).toBe('"Say ""hi""","a,b","one\ntwo"\r\n')
  })

  it("disarms formulas but leaves numbers alone", () => {
    expect(row("=1+1", "+1", "-1", "@x", " =1", -5)).toBe("'=1+1,'+1,'-1,'@x,' =1,-5\r\n")
    expect(row("\t=1")).toBe("'\t=1\r\n")
    expect(row("\r=1")).toBe('"\'\r=1"\r\n')
  })

  it("leaves blanks empty", () => {
    expect(row(null, undefined, "")).toBe(",,\r\n")
  })
})
