import {
  APP_ROLES,
  CHAPTER_OFFICER_ROLES,
  ORG_ADMIN_ROLES,
  STAFF_MESSAGING_ROLES,
  type AppRole,
  type ConversationType,
} from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"

/**
 * Who may message whom. Many members are minors, so families are only
 * reachable by the people responsible for them:
 * - A parent can write to tutors assigned to their student and to the leaders
 *   of their chapter. Never to another parent.
 * - A tutor can write to the parents of students assigned to them.
 * - Chapter leaders can write to families in their chapter, and the board and
 *   program administrators to any family.
 * - Tutors, volunteers, officers and the board can all write to each other.
 */

export type ActiveRole = {
  userId: string
  role: AppRole
  chapterId: string | null
  chapterName: string | null
}

/** An active assignment: this tutor teaches this parent's student. */
export type Tutoring = {
  studentId: string
  studentName: string
  parentId: string
  tutorId: string
  chapterId: string
}

export type Child = { parentId: string; name: string }

/**
 * Messages between board members are for the board only, also after one of the
 * accounts is deleted. A family's thread is
 * never private, even when both people in it are on the board.
 */
export const isBoardThread = (
  type: ConversationType,
  memberIds: string[],
  boardIds: Set<string>
) => type === "direct" && memberIds.length > 0 && memberIds.every((id) => boardIds.has(id))

type ContactKind = "Families" | "Tutors" | "Leaders" | "Volunteers" | "Organization"

export type Contact = {
  id: string
  kind: ContactKind
  /** Heading the person is listed under. */
  group: string
  /** Lower comes first. */
  rank: number
  detail: string
}

const OTHER_CHAPTERS = "Other chapters"
const LAST = 9

const ORG_LEVEL_ORDER: ContactKind[] = [
  "Organization",
  "Leaders",
  "Tutors",
  "Volunteers",
  "Families",
]
const LEADER_ORDER: ContactKind[] = [
  "Families",
  "Tutors",
  "Leaders",
  "Volunteers",
  "Organization",
]
const MEMBER_ORDER: ContactKind[] = ["Leaders", "Tutors", "Volunteers", "Organization"]

const KIND_OF_ROLE: Record<AppRole, ContactKind> = {
  student_parent: "Families",
  tutor: "Tutors",
  volunteer: "Volunteers",
  chapter_officer: "Leaders",
  chapter_president: "Leaders",
  corporate_officer: "Organization",
  program_administrator: "Organization",
  board_of_director: "Organization",
}

const joinNames = (names: string[]) => new Intl.ListFormat("en").format(names)

const withChapter = (text: string, chapterName: string | null) =>
  chapterName ? `${text}, ${chapterName}` : text

/** Most senior role first. */
const bySeniority = (a: ActiveRole, b: ActiveRole) =>
  APP_ROLES.indexOf(b.role) - APP_ROLES.indexOf(a.role)

/** The assignment only counts while the tutor still tutors in that chapter. */
export function isCurrent(tutoring: Tutoring, roles: ActiveRole[]) {
  return roles.some(
    (r) =>
      r.userId === tutoring.tutorId &&
      r.role === "tutor" &&
      r.chapterId === tutoring.chapterId
  )
}

function describeViewer(mine: ActiveRole[]) {
  const has = (roles: AppRole[]) => mine.some((r) => roles.includes(r.role))
  const chapters = new Set(mine.flatMap((r) => r.chapterId ?? []))
  return {
    isStaff: has(STAFF_MESSAGING_ROLES),
    isTutor: has(["tutor"]),
    isOrgAdmin: has(ORG_ADMIN_ROLES),
    /** Works with the whole organization rather than one chapter. */
    isOrgLevel: has([...ORG_ADMIN_ROLES, "corporate_officer"]) || chapters.size === 0,
    chapters,
    ledChapters: new Set(
      mine
        .filter((r) => CHAPTER_OFFICER_ROLES.includes(r.role))
        .flatMap((r) => r.chapterId ?? [])
    ),
  }
}
type Viewer = ReturnType<typeof describeViewer>

function mayWriteTo(viewer: Viewer, { role, chapterId }: ActiveRole) {
  const inside = (chapters: Set<string>) => chapterId !== null && chapters.has(chapterId)
  if (role === "student_parent") return viewer.isOrgAdmin || inside(viewer.ledChapters)
  if (viewer.isStaff) return true
  return CHAPTER_OFFICER_ROLES.includes(role) && inside(viewer.chapters)
}

function groupName(viewer: Viewer, kind: ContactKind, { chapterId, chapterName }: ActiveRole) {
  if (kind === "Organization") return kind
  const byChapter = chapterName ? `${chapterName} ${kind.toLowerCase()}` : kind
  if (viewer.isOrgLevel) return byChapter

  if (chapterId && !viewer.chapters.has(chapterId)) return OTHER_CHAPTERS
  const isLeader = viewer.ledChapters.size > 0
  if (kind === "Leaders") return isLeader ? "Officers" : "Chapter leaders"
  if (viewer.ledChapters.size > 1) return byChapter
  return kind === "Tutors" && viewer.isTutor && !isLeader ? "Fellow tutors" : kind
}

function contactFromRole(viewer: Viewer, row: ActiveRole, children: Child[]): Contact {
  const kind = KIND_OF_ROLE[row.role]
  const group = groupName(viewer, kind, row)
  const order = viewer.isOrgLevel
    ? ORG_LEVEL_ORDER
    : viewer.ledChapters.size
      ? LEADER_ORDER
      : MEMBER_ORDER

  const names = children.filter((c) => c.parentId === row.userId).map((c) => c.name)
  const title =
    kind === "Families" && names.length
      ? `Parent of ${joinNames(names)}`
      : ROLE_LABELS[row.role]
  return {
    id: row.userId,
    kind,
    group,
    rank: group === OTHER_CHAPTERS ? LAST : order.indexOf(kind) + 1,
    detail: withChapter(title, row.chapterName),
  }
}

/** The viewer's own tutors, or the families they tutor. */
function assignedContacts(userId: string, roles: ActiveRole[], tutoring: Tutoring[]): Contact[] {
  const current = tutoring.filter((t) => isCurrent(t, roles))
  const students = (rows: Tutoring[]) => joinNames(rows.map((t) => t.studentName))

  const myTutors = Map.groupBy(
    current.filter((t) => t.parentId === userId),
    (t) => t.tutorId
  )
  const myFamilies = Map.groupBy(
    current.filter((t) => t.tutorId === userId),
    (t) => t.parentId
  )
  return [
    ...[...myTutors].map(([id, rows]) => ({
      id,
      kind: "Tutors" as const,
      group: "Your tutors",
      rank: 0,
      detail: `${students(rows)}'s tutor`,
    })),
    ...[...myFamilies].map(([id, rows]) => ({
      id,
      kind: "Families" as const,
      group: "Your families",
      rank: 0,
      detail: `${students(rows)}'s parent`,
    })),
  ]
}

/**
 * Everyone this member may start a conversation with, each listed once under
 * the group that matters most to them.
 */
export function contactsFor(
  userId: string,
  roles: ActiveRole[],
  tutoring: Tutoring[],
  children: Child[] = []
): Contact[] {
  const mine = roles.filter((r) => r.userId === userId)
  if (!mine.length) return []

  const viewer = describeViewer(mine)
  const contacts = [
    ...assignedContacts(userId, roles, tutoring),
    ...roles
      .toSorted(bySeniority)
      .filter((row) => mayWriteTo(viewer, row))
      .map((row) => contactFromRole(viewer, row, children)),
  ].sort((a, b) => a.rank - b.rank)

  const active = new Set(roles.map((r) => r.userId))
  const listed = new Set([userId])
  return contacts.filter(({ id }) => {
    if (listed.has(id) || !active.has(id)) return false
    listed.add(id)
    return true
  })
}

/**
 * Whether two members may keep talking. Either one being allowed to write
 * first is enough, so a parent can answer the board.
 */
export function mayTalk(a: string, b: string, roles: ActiveRole[], tutoring: Tutoring[]) {
  const reaches = (from: string, to: string) =>
    contactsFor(from, roles, tutoring).some((contact) => contact.id === to)
  return reaches(a, b) || reaches(b, a)
}

/** How a member is introduced next to their name. */
export function describeMember(userId: string, roles: ActiveRole[]) {
  const [top] = roles.filter((r) => r.userId === userId).sort(bySeniority)
  return top ? withChapter(ROLE_LABELS[top.role], top.chapterName) : "No longer active"
}

/** The chapter whose leaders can review a conversation: a shared one if any. */
export function chapterForPair(a: string, b: string, roles: ActiveRole[]) {
  const chaptersOf = (id: string) =>
    roles.filter((r) => r.userId === id).flatMap((r) => r.chapterId ?? [])
  const [first, second] = [chaptersOf(a), chaptersOf(b)]
  return first.find((id) => second.includes(id)) ?? first[0] ?? second[0] ?? null
}
