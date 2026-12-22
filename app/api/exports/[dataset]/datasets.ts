import "server-only"

import {
  canApproveVolunteerHours,
  canManageLessons,
  canReviewApplicants,
  canViewDonations,
} from "@/lib/auth/permissions"
import { getUserRoles, verifySession } from "@/lib/auth/session"
import { fetchAllOrThrow } from "@/lib/data/fetch-all"
import { getScopedChapterIds } from "@/lib/data/scope"
import { dateKey, formatTime } from "@/lib/format/date"
import { createAdminClient } from "@/lib/supabase/admin"
import { hourReviewScope, withinReviewScope } from "@/lib/volunteer/review-scope"
import type { Donation, Lesson, Student, VolunteerHour } from "@/types/database"
import type { Cell } from "./csv"

type InChapter<Row> = Row & { chapters: { name: string } | null }

type LessonRow = InChapter<Lesson> & {
  students: { first_name: string; last_name: string } | null
}

type Dataset = {
  isAllowed: () => Promise<boolean>
  headers: string[]
  /** Only rows the caller may see. These read as the service role. */
  loadRows: () => Promise<Cell[][]>
}

const ORG_WIDE = "Whole organization"
const IDS_PER_REQUEST = 200

const localDateTime = (value: string) => `${dateKey(value)} ${formatTime(value)}`

async function peopleById(userIds: (string | null)[]) {
  const ids = [...new Set(userIds.filter((id) => id !== null))]
  const people = new Map<string, { full_name: string; email: string | null }>()
  for (let i = 0; i < ids.length; i += IDS_PER_REQUEST) {
    const { data, error } = await createAdminClient()
      .from("profiles")
      .select("id, full_name, email")
      .in("id", ids.slice(i, i + IDS_PER_REQUEST))
    if (error) throw error
    for (const person of data) people.set(person.id, person)
  }
  return people
}

async function loadDonations() {
  const donations = await fetchAllOrThrow<InChapter<Donation>>(
    createAdminClient()
      .from("donations")
      .select("*, chapters(name)")
      .order("donated_at", { ascending: false })
      .order("id")
  )
  return donations.map((d) => [
    dateKey(d.donated_at),
    d.amount,
    d.currency,
    d.net_amount,
    d.fee_amount,
    d.status,
    d.source,
    d.payer_name,
    d.payer_email,
    d.chapters?.name ?? ORG_WIDE,
    d.notes,
  ])
}

async function loadVolunteerHours() {
  const scope = hourReviewScope(await getUserRoles())
  const hours = await fetchAllOrThrow<InChapter<VolunteerHour>>(
    withinReviewScope(createAdminClient().from("volunteer_hours").select("*, chapters(name)"), scope)
      .order("activity_date", { ascending: false })
      .order("id")
  )
  const people = await peopleById(hours.map((h) => h.user_id))
  return hours.map((h) => [
    people.get(h.user_id)?.full_name,
    people.get(h.user_id)?.email,
    h.chapters?.name ?? ORG_WIDE,
    h.activity_date,
    h.category,
    h.hours,
    h.status,
    h.description,
  ])
}

async function loadFamilies() {
  const chapterIds = await getScopedChapterIds()
  const query = createAdminClient().from("students").select("*, chapters(name)")
  const students = await fetchAllOrThrow<InChapter<Student>>(
    (chapterIds ? query.in("chapter_id", chapterIds) : query)
      .order("created_at", { ascending: false })
      .order("id")
  )
  const people = await peopleById(students.map((s) => s.parent_user_id))
  return students.map((s) => [
    `${s.first_name} ${s.last_name}`,
    s.status,
    s.instrument,
    s.skill_level,
    s.financial_aid ? "yes" : "no",
    s.chapters?.name,
    people.get(s.parent_user_id)?.full_name,
    people.get(s.parent_user_id)?.email,
    dateKey(s.created_at),
  ])
}

/** Every lesson in the chapters they lead, plus the lessons they teach. */
async function loadLessons() {
  const user = await verifySession()
  const chapterIds = await getScopedChapterIds()
  const query = createAdminClient()
    .from("lessons")
    .select("*, chapters(name), students(first_name, last_name)")
  const lessons = await fetchAllOrThrow<LessonRow>(
    (chapterIds
      ? query.or(`tutor_user_id.eq.${user.id},chapter_id.in.(${chapterIds.join(",")})`)
      : query
    )
      .order("scheduled_start", { ascending: false })
      .order("id")
  )
  const people = await peopleById(lessons.map((l) => l.tutor_user_id))
  return lessons.map((l) => [
    localDateTime(l.scheduled_start),
    localDateTime(l.scheduled_end),
    l.status,
    l.students && `${l.students.first_name} ${l.students.last_name}`,
    people.get(l.tutor_user_id ?? "")?.full_name,
    l.chapters?.name,
    l.location,
  ])
}

export const DATASETS: Record<string, Dataset | undefined> = {
  donations: {
    isAllowed: canViewDonations,
    headers: ["Date", "Amount", "Currency", "Net", "Fees", "Status", "Source", "Donor name", "Donor email", "Chapter", "Notes"],
    loadRows: loadDonations,
  },
  "volunteer-hours": {
    isAllowed: () => canApproveVolunteerHours(),
    headers: ["Volunteer", "Email", "Chapter", "Activity date", "Category", "Hours", "Status", "Description"],
    loadRows: loadVolunteerHours,
  },
  families: {
    isAllowed: () => canReviewApplicants(),
    headers: ["Student", "Status", "Instrument", "Skill level", "Financial aid", "Chapter", "Parent", "Parent email", "Enrolled"],
    loadRows: loadFamilies,
  },
  lessons: {
    isAllowed: () => canManageLessons(),
    headers: ["Start", "End", "Status", "Student", "Tutor", "Chapter", "Location"],
    loadRows: loadLessons,
  },
}
