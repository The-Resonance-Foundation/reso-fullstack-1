import { describe, expect, it } from "vitest"
import {
  canApproveVolunteerHours,
  canAssignRole,
  canAuditMessages,
  canLogVolunteerHours,
  canManageDonations,
  canManageEvents,
  canManageLessons,
  canRemoveRole,
  canReviewApplicants,
  canViewAuditLogs,
  canViewDonations,
  isBoardAppointment,
  isChapterRole,
  ledChapterIds,
  type HeldRole,
} from "@/lib/auth/role-rules"
import { APP_ROLES, type AppRole } from "@/types/enums"

const A = "chapter-a"
const B = "chapter-b"
const held = (role: AppRole, chapter_id: string | null = null): HeldRole => ({ role, chapter_id })

const board = [held("board_of_director")]
const admin = [held("program_administrator")]
const corporate = [held("corporate_officer")]
const president = [held("chapter_president", A)]
const officer = [held("chapter_officer", A)]
const tutor = [held("tutor", A)]

const assignable = (roles: HeldRole[], chapterId: string | null) =>
  APP_ROLES.filter((role) => canAssignRole(roles, role, chapterId))
const removable = (roles: HeldRole[], chapterId: string | null) =>
  APP_ROLES.filter((role) => canRemoveRole(roles, role, chapterId))

describe("ledChapterIds", () => {
  it("lists each chapter someone runs once, and no others", () => {
    expect(
      ledChapterIds([...officer, ...president, held("tutor", B), held("board_of_director")])
    ).toEqual([A])
  })
})

describe("assigning and removing roles", () => {
  it("lets the board do everything", () => {
    expect(assignable(board, null)).toEqual([...APP_ROLES])
    expect(removable(board, null)).toEqual([...APP_ROLES])
  })

  it("keeps presidents, corporate officers and the board out of admins' hands", () => {
    expect(assignable(admin, null)).toEqual([
      "student_parent",
      "tutor",
      "volunteer",
      "chapter_officer",
      "program_administrator",
    ])
  })

  it("lets only the board remove a chapter officer or president", () => {
    for (const roles of [admin, president, officer]) {
      expect(canRemoveRole(roles, "chapter_officer", A)).toBe(false)
      expect(canRemoveRole(roles, "chapter_president", A)).toBe(false)
    }
  })

  it("limits chapter leaders to their own chapter", () => {
    expect(assignable(officer, A)).toEqual([
      "student_parent",
      "tutor",
      "volunteer",
      "chapter_officer",
    ])
    expect(removable(officer, A)).toEqual(["student_parent", "tutor", "volunteer"])
    expect(assignable(officer, B)).toEqual([])
    expect(removable(officer, B)).toEqual([])
  })

  it("leaves organization-wide volunteers to admins", () => {
    expect(canRemoveRole(admin, "volunteer", null)).toBe(true)
    expect(canRemoveRole(officer, "volunteer", null)).toBe(false)
  })

  it("gives nothing to people without authority", () => {
    for (const roles of [[], tutor, corporate, [held("student_parent", A)]]) {
      expect(assignable(roles, A)).toEqual([])
      expect(removable(roles, A)).toEqual([])
    }
  })

  it("knows which roles need a chapter or a board appointment", () => {
    expect(APP_ROLES.filter(isChapterRole)).toEqual([
      "student_parent",
      "tutor",
      "chapter_officer",
      "chapter_president",
    ])
    expect(APP_ROLES.filter(isBoardAppointment)).toEqual([
      "chapter_president",
      "corporate_officer",
      "board_of_director",
    ])
  })
})

describe("chapter work", () => {
  it("limits reviewers to their chapter and corporate applications to admins", () => {
    expect(canReviewApplicants(officer)).toBe(true)
    expect(canReviewApplicants(officer, A)).toBe(true)
    expect(canReviewApplicants(officer, B)).toBe(false)
    expect(canReviewApplicants(officer, null)).toBe(false)
    expect(canReviewApplicants(admin, null)).toBe(true)
    expect(canReviewApplicants(corporate)).toBe(false)
  })

  it("keeps lesson management for officers who also tutor elsewhere", () => {
    const both = [...officer, held("tutor", B)]
    expect(canManageLessons(both, A)).toBe(true)
    expect(canManageLessons(both, B)).toBe(true)
    expect(canManageLessons(tutor, B)).toBe(false)
  })

  it("lets corporate officers run organization-wide events only", () => {
    expect(canManageEvents(corporate)).toBe(true)
    expect(canManageEvents(corporate, A)).toBe(false)
    expect(canManageEvents(officer)).toBe(false)
    expect(canManageEvents(officer, A)).toBe(true)
  })
})

describe("volunteer hours and message safety", () => {
  it("leaves records without a chapter to the board", () => {
    for (const rule of [canApproveVolunteerHours, canAuditMessages]) {
      expect(rule(board, null)).toBe(true)
      expect(rule(admin, null)).toBe(false)
      expect(rule(admin, A)).toBe(true)
      expect(rule(president, A)).toBe(true)
      expect(rule(president, B)).toBe(false)
      expect(rule(officer, A)).toBe(false)
    }
  })

  it("opens organization-wide hours to people whose role has no chapter", () => {
    expect(canLogVolunteerHours([held("volunteer")], null)).toBe(true)
    expect(canLogVolunteerHours(tutor, null)).toBe(false)
    expect(canLogVolunteerHours(tutor, A)).toBe(true)
    expect(canLogVolunteerHours(tutor, B)).toBe(false)
  })
})

describe("money and audit logs", () => {
  it("keeps donations with the board", () => {
    for (const rule of [canViewDonations, canManageDonations]) {
      expect(rule(board)).toBe(true)
      expect(rule(admin)).toBe(false)
      expect(rule(corporate)).toBe(false)
      expect(rule(officer)).toBe(false)
    }
  })

  it("shows audit logs to the board and program administrators", () => {
    expect(canViewAuditLogs(board)).toBe(true)
    expect(canViewAuditLogs(admin)).toBe(true)
    expect(canViewAuditLogs(corporate)).toBe(false)
  })
})
