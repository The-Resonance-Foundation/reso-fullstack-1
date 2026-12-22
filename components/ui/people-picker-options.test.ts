import { describe, expect, it } from "vitest"
import { kindsOf, narrowPeople, type PickerPerson } from "@/components/ui/people-picker-options"

const people = (count: number, group: string, kind?: string): PickerPerson[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${group}-${i}`,
    name: `${group} ${i}`,
    detail: kind,
    group,
    kind,
  }))

describe("narrowPeople", () => {
  it("lists everyone in a short list", () => {
    const list = [...people(3, "Your tutors", "Tutors"), ...people(4, "Leaders", "Leaders")]
    expect(narrowPeople(list, "", "")).toEqual({ shown: list, hidden: 0 })
    expect(kindsOf(list)).toEqual([])
  })

  it("starts a long list with the closest groups that fit", () => {
    const close = people(3, "Your families", "Families")
    const list = [...close, ...people(40, "Tutors", "Tutors")]
    expect(narrowPeople(list, "", "")).toEqual({ shown: close, hidden: 40 })
    expect(kindsOf(list)).toEqual([
      ["Families", 3],
      ["Tutors", 40],
    ])
  })

  it("shows the start of the first group when even that is too long", () => {
    const list = [...people(30, "Families", "Families"), ...people(2, "Tutors", "Tutors")]
    expect(narrowPeople(list, "", "")).toMatchObject({ hidden: 20 })
  })

  it("narrows by kind and by every word typed", () => {
    const list = [...people(10, "Families", "Families"), ...people(10, "Tutors", "Tutors")]
    expect(narrowPeople(list, "", "Tutors").shown).toHaveLength(10)
    expect(narrowPeople(list, "tutors 7", "").shown.map((p) => p.id)).toEqual(["Tutors-7"])
  })

  it("never lists more than fifty at once", () => {
    expect(narrowPeople(people(80, "Families"), "", "")).toMatchObject({ hidden: 30 })
  })
})
