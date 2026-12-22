import { describe, expect, it } from "vitest"
import {
  chapterForPair,
  contactsFor,
  describeMember,
  isBoardThread,
  mayTalk,
  type ActiveRole,
  type Tutoring,
} from "@/lib/messaging/contacts"
import type { AppRole } from "@/types/enums"

const CHAPTERS: Record<string, string> = { a: "Rock Hill", b: "McKinney North" }

const role = (userId: string, name: AppRole, chapterId: string | null = null): ActiveRole => ({
  userId,
  role: name,
  chapterId,
  chapterName: chapterId && CHAPTERS[chapterId],
})

const roles: ActiveRole[] = [
  role("board", "board_of_director"),
  role("admin", "program_administrator"),
  role("corporate", "corporate_officer"),
  role("volunteer", "volunteer"),
  role("president", "chapter_president", "a"),
  role("officer", "chapter_officer", "a"),
  role("officerB", "chapter_officer", "b"),
  role("tutor", "tutor", "a"),
  role("tutor2", "tutor", "a"),
  role("tutorB", "tutor", "b"),
  role("parent", "student_parent", "a"),
  role("parent2", "student_parent", "a"),
  role("parentB", "student_parent", "b"),
]

const tutoring: Tutoring[] = [
  { studentId: "sam", studentName: "Sam", parentId: "parent", tutorId: "tutor", chapterId: "a" },
]

const groups = (userId: string, extraRoles: ActiveRole[] = []) =>
  contactsFor(userId, [...roles, ...extraRoles], tutoring).map((c) => `${c.group}: ${c.id}`)
const ids = (userId: string) => contactsFor(userId, roles, tutoring).map((c) => c.id)

describe("contactsFor", () => {
  it("gives a parent their tutors first, then chapter leaders, and nobody else", () => {
    expect(groups("parent")).toEqual([
      "Your tutors: tutor",
      "Chapter leaders: president",
      "Chapter leaders: officer",
    ])
    expect(contactsFor("parent", roles, tutoring)[0].detail).toBe("Sam's tutor")
  })

  it("never lists another parent for a parent, or an unassigned tutor", () => {
    expect(ids("parent2")).toEqual(["president", "officer"])
  })

  it("gives a tutor only the families they teach", () => {
    expect(groups("tutor").slice(0, 4)).toEqual([
      "Your families: parent",
      "Chapter leaders: president",
      "Chapter leaders: officer",
      "Fellow tutors: tutor2",
    ])
    expect(ids("tutor")).not.toContain("parent2")
    expect(ids("tutorB")).not.toContain("parentB")
  })

  it("ignores an assignment once the tutor role is gone", () => {
    const withoutTutor = roles.filter((r) => r.userId !== "tutor")
    const ids = contactsFor("parent", withoutTutor, tutoring).map((c) => c.id)
    expect(ids).toEqual(["president", "officer"])
  })

  it("gives an officer only their own chapter's families", () => {
    expect(groups("officer").slice(0, 4)).toEqual([
      "Families: parent",
      "Families: parent2",
      "Tutors: tutor",
      "Tutors: tutor2",
    ])
    expect(ids("officer")).not.toContain("parentB")
  })

  it("splits families by chapter for someone who runs two", () => {
    const list = groups("officer", [role("officer", "chapter_president", "b")])
    expect(list).toContain("Rock Hill families: parent")
    expect(list).toContain("McKinney North families: parentB")
  })

  it("lists officers of other chapters after the officer's own", () => {
    const list = groups("officer")
    expect(list).toContain("Officers: president")
    expect(list.slice(-2)).toEqual(["Other chapters: officerB", "Other chapters: tutorB"])
  })

  it("lists members by chapter for the whole organization's leaders", () => {
    const list = groups("board")
    expect(list).toContain("Rock Hill leaders: president")
    expect(list).toContain("McKinney North tutors: tutorB")
    expect(list).toContain("Volunteers: volunteer")
  })

  it("gives the board everyone, once each", () => {
    expect(ids("board").sort()).toEqual(
      [...new Set(roles.map((r) => r.userId))].filter((id) => id !== "board").sort()
    )
  })

  it("keeps families from volunteers and corporate officers", () => {
    for (const id of ["volunteer", "corporate"]) {
      expect(ids(id).filter((contact) => contact.startsWith("parent"))).toEqual([])
    }
  })

  it("lists someone with several roles once, under the closest group", () => {
    const list = groups("tutor", [
      role("parent", "chapter_officer", "a"),
      role("president", "tutor", "a"),
    ])
    expect(list.filter((entry) => entry.endsWith(": parent"))).toEqual(["Your families: parent"])
    expect(list.filter((entry) => entry.endsWith(": president"))).toEqual([
      "Chapter leaders: president",
    ])
  })

  it("gives nothing to someone without an active role", () => {
    expect(ids("guest")).toEqual([])
  })

  it("names the children an officer would search by", () => {
    const children = [
      { parentId: "parent", name: "Sam" },
      { parentId: "parent", name: "Sky" },
    ]
    const [first] = contactsFor("officer", roles, [], children)
    expect(first.detail).toBe("Parent of Sam and Sky, Rock Hill")
  })
})

describe("mayTalk", () => {
  it("lets a parent answer someone who may write to them", () => {
    expect(ids("parent")).not.toContain("board")
    expect(mayTalk("parent", "board", roles, tutoring)).toBe(true)
  })

  it("closes a conversation between a parent and a tutor who isn't theirs", () => {
    expect(mayTalk("parent", "tutor", roles, tutoring)).toBe(true)
    expect(mayTalk("parent", "tutor", roles, [])).toBe(false)
  })
})

describe("describeMember", () => {
  it("shows the most senior role", () => {
    const both = [role("x", "tutor", "a"), role("x", "chapter_president", "a")]
    expect(describeMember("x", both)).toBe("Chapter President, Rock Hill")
    expect(describeMember("gone", roles)).toBe("No longer active")
  })
})

describe("chapterForPair", () => {
  it("prefers a shared chapter, then either one, then none", () => {
    const mixed = [...roles, role("tutorB", "tutor", "a")]
    expect(chapterForPair("tutorB", "parent", mixed)).toBe("a")
    expect(chapterForPair("board", "parentB", roles)).toBe("b")
    expect(chapterForPair("board", "corporate", roles)).toBeNull()
  })
})

describe("isBoardThread", () => {
  const boardIds = new Set(["bea", "ben"])

  it("covers a direct conversation where everyone is on the board", () => {
    expect(isBoardThread("direct", ["bea", "ben"], boardIds)).toBe(true)
    expect(isBoardThread("direct", ["bea", "admin"], boardIds)).toBe(false)
  })

  it("still covers it when the other account is gone", () => {
    expect(isBoardThread("direct", ["bea"], boardIds)).toBe(true)
  })

  it("never covers a family's thread or an empty one", () => {
    expect(isBoardThread("tutor_student", ["bea", "ben"], boardIds)).toBe(false)
    expect(isBoardThread("direct", [], boardIds)).toBe(false)
  })
})
