import "server-only"

import { cache } from "react"
import { canViewDonations } from "@/lib/auth/permissions"
import { verifySession } from "@/lib/auth/session"
import { DONATION_ACTIONS } from "@/lib/data/audit-logs"
import { fetchAll } from "@/lib/data/fetch-all"
import { getVolunteersForReviewer } from "@/lib/data/members"
import { getPendingReviews } from "@/lib/data/nav-badges"
import { getProfilesById } from "@/lib/data/profiles"
import { getScopedChapterIds, inScope } from "@/lib/data/scope"
import { countByWeek, recentWeeks, startOfWeek } from "@/lib/data/weekly"
import { dateKey } from "@/lib/format/date"
import { addDays, dayRange } from "@/lib/reminders/days"
import { createAdminClient } from "@/lib/supabase/admin"
import { getServerClientOrThrow } from "@/lib/supabase/server"
import { sumVolunteerHours } from "@/lib/volunteer/totals"

/** Numbers for the dashboard. Days, weeks and months are in our own time zone. */

const COUNT_ONLY = { count: "exact", head: true } as const

const now = () => new Date().toISOString()
const startOfDay = (day: string) => dayRange(day).from
const startOfMonth = () => `${dateKey().slice(0, 7)}-01`
const startOfYear = () => `${dateKey().slice(0, 4)}-01-01`

export type AdminDashboardStats = {
  activeStudents: number
  pendingStudents: number
  activeTutors: number
  activeVolunteers: number
  upcomingLessons7d: number
  pendingApplicants: number
  pendingVolunteerHours: number
  volunteerHoursThisMonth: number
}

export const getAdminDashboardStats = cache(async (): Promise<AdminDashboardStats> => {
  const chapterIds = await getScopedChapterIds()
  const admin = createAdminClient()

  const activeTutors = admin
    .from("user_roles")
    .select("*", COUNT_ONLY)
    .match({ role: "tutor", status: "active" })
  const activeStudents = admin.from("students").select("*", COUNT_ONLY).eq("status", "active")
  const upcomingLessons = admin
    .from("lessons")
    .select("*", COUNT_ONLY)
    .eq("status", "scheduled")
    .gte("scheduled_start", now())
    .lt("scheduled_start", startOfDay(addDays(dateKey(), 7)))
  const hoursThisMonth = admin
    .from("volunteer_hours")
    .select("hours")
    .eq("status", "approved")
    .gte("activity_date", startOfMonth())
    .order("id")

  const [students, tutors, volunteers, lessons, hours, pending] = await Promise.all([
    inScope(activeStudents, chapterIds),
    inScope(activeTutors, chapterIds),
    getVolunteersForReviewer(),
    inScope(upcomingLessons, chapterIds),
    fetchAll<{ hours: number }>("hoursThisMonth", inScope(hoursThisMonth, chapterIds)),
    getPendingReviews(),
  ])

  return {
    activeStudents: students.count ?? 0,
    pendingStudents: pending.students,
    activeTutors: tutors.count ?? 0,
    activeVolunteers: volunteers.filter(({ status }) => status === "active").length,
    upcomingLessons7d: lessons.count ?? 0,
    pendingApplicants: pending.applicants,
    pendingVolunteerHours: pending.hours,
    volunteerHoursThisMonth: sumVolunteerHours(hours),
  }
})

type MonthlyDonationPoint = {
  month: string
  total: number
  count: number
}

export const getDonationSeries = cache(
  async (months = 12): Promise<MonthlyDonationPoint[]> => {
    const supabase = await getServerClientOrThrow()
    const { data, error } = await supabase.rpc("get_donation_monthly_totals", {
      month_count: months,
    })
    if (error) {
      console.error("getDonationSeries", error.message)
      return []
    }
    return (data ?? []).map(
      (row: { month: string; total: unknown; donation_count: unknown }) => ({
        month: row.month,
        total: Number(row.total ?? 0),
        count: Number(row.donation_count ?? 0),
      })
    )
  }
)

export type WeeklyLessonPoint = {
  weekStart: string
  count: number
}

/** Lessons held each week, including this week so far. */
export const getLessonsPerWeek = cache(async (count = 8): Promise<WeeklyLessonPoint[]> => {
  const weeks = recentWeeks(dateKey(), count)
  const query = createAdminClient()
    .from("lessons")
    .select("scheduled_start")
    .gte("scheduled_start", startOfDay(weeks[0]))
    .lte("scheduled_start", now())
    .neq("status", "cancelled")
    .order("id")
  const lessons = await fetchAll<{ scheduled_start: string }>(
    "getLessonsPerWeek",
    inScope(query, await getScopedChapterIds())
  )
  return countByWeek(lessons.map((lesson) => lesson.scheduled_start), weeks)
})

export type ActivityItem = {
  id: string
  summary: string
  action: string
  createdAt: string
  actorName: string | null
}

export const getRecentActivity = cache(async (): Promise<ActivityItem[]> => {
  const supabase = await getServerClientOrThrow()
  let query = supabase
    .from("audit_logs")
    .select("id, summary, action, created_at, actor_user_id")
    .order("created_at", { ascending: false })
    .limit(8)
  if (!(await canViewDonations())) {
    query = query.not("action", "in", `(${DONATION_ACTIONS.join(",")})`)
  }
  const { data, error } = await query
  if (error) console.error("getRecentActivity", error.message)

  const rows = data ?? []
  const actors = await getProfilesById(rows.map((row) => row.actor_user_id))
  return rows.map((row) => ({
    id: row.id,
    summary: row.summary,
    action: row.action,
    createdAt: row.created_at,
    actorName: actors.get(row.actor_user_id)?.full_name ?? null,
  }))
})

export type ParentDashboardStats = {
  activeStudents: number
  pendingStudents: number
  upcomingLessons: number
  openAssignments: number
  practiceMinutesThisWeek: number
  practiceByDay: { day: string; minutes: number }[]
}

/** The practice numbers cover the last seven days, ending today. */
export const getParentDashboardStats = cache(async (): Promise<ParentDashboardStats> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const days = Array.from({ length: 7 }, (_, i) => addDays(dateKey(), i - 6))

  const { data } = await supabase
    .from("students")
    .select("id, status")
    .eq("parent_user_id", user.id)
  const students = data ?? []
  const studentIds = students.map((student) => student.id)

  const [lessons, assignments, practice] = await Promise.all([
    supabase
      .from("lessons")
      .select("*", COUNT_ONLY)
      .in("student_id", studentIds)
      .eq("status", "scheduled")
      .gte("scheduled_start", now()),
    supabase
      .from("assignments")
      .select("*", COUNT_ONLY)
      .in("student_id", studentIds)
      .eq("status", "assigned"),
    supabase
      .from("practice_logs")
      .select("minutes, practiced_on")
      .in("student_id", studentIds)
      .gte("practiced_on", days[0]),
  ])

  const practiceByDay = days.map((day) => ({
    day,
    minutes: (practice.data ?? [])
      .filter((log) => log.practiced_on === day)
      .reduce((total, log) => total + log.minutes, 0),
  }))

  return {
    activeStudents: students.filter((student) => student.status === "active").length,
    pendingStudents: students.filter((student) => student.status === "pending").length,
    upcomingLessons: lessons.count ?? 0,
    openAssignments: assignments.count ?? 0,
    practiceMinutesThisWeek: practiceByDay.reduce((total, { minutes }) => total + minutes, 0),
    practiceByDay,
  }
})

export type TutorDashboardStats = {
  assignedStudents: number
  lessonsThisWeek: number
  hoursThisMonth: number
  openAssignments: number
}

export const getTutorDashboardStats = cache(async (): Promise<TutorDashboardStats> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()
  const week = startOfWeek(dateKey())

  const [students, lessons, hours, assignments] = await Promise.all([
    supabase
      .from("student_tutor_assignments")
      .select("*", COUNT_ONLY)
      .match({ tutor_user_id: user.id, status: "active" }),
    supabase
      .from("lessons")
      .select("*", COUNT_ONLY)
      .eq("tutor_user_id", user.id)
      .neq("status", "cancelled")
      .gte("scheduled_start", startOfDay(week))
      .lt("scheduled_start", startOfDay(addDays(week, 7))),
    supabase
      .from("volunteer_hours")
      .select("hours")
      .eq("user_id", user.id)
      .neq("status", "rejected")
      .gte("activity_date", startOfMonth()),
    supabase
      .from("assignments")
      .select("*", COUNT_ONLY)
      .match({ tutor_user_id: user.id, status: "submitted" }),
  ])

  return {
    assignedStudents: students.count ?? 0,
    lessonsThisWeek: lessons.count ?? 0,
    hoursThisMonth: sumVolunteerHours(hours.data ?? []),
    openAssignments: assignments.count ?? 0,
  }
})

export type VolunteerDashboardStats = {
  approvedHoursThisYear: number
  pendingHours: number
  certificates: number
}

export const getVolunteerDashboardStats = cache(async (): Promise<VolunteerDashboardStats> => {
  const user = await verifySession()
  const supabase = await getServerClientOrThrow()

  const [approved, pending, certificates] = await Promise.all([
    supabase
      .from("volunteer_hours")
      .select("hours")
      .match({ user_id: user.id, status: "approved" })
      .gte("activity_date", startOfYear()),
    supabase
      .from("volunteer_hours")
      .select("hours")
      .match({ user_id: user.id, status: "pending" }),
    supabase.from("certificates").select("*", COUNT_ONLY).eq("user_id", user.id),
  ])

  return {
    approvedHoursThisYear: sumVolunteerHours(approved.data ?? []),
    pendingHours: sumVolunteerHours(pending.data ?? []),
    certificates: certificates.count ?? 0,
  }
})

export type UpcomingEvent = {
  id: string
  title: string
  startsAt: string
  location: string | null
}

export const getUpcomingEventsBrief = cache(
  async (limit = 3): Promise<UpcomingEvent[]> => {
    const supabase = await getServerClientOrThrow()
    const { data, error } = await supabase
      .from("events")
      .select("id, title, starts_at, location")
      .eq("status", "published")
      .gte("starts_at", new Date().toISOString())
      .order("starts_at", { ascending: true })
      .limit(limit)

    if (error) {
      console.error("getUpcomingEventsBrief", error.message)
      return []
    }
    return (data ?? []).map((row) => ({
      id: row.id,
      title: row.title,
      startsAt: row.starts_at,
      location: row.location,
    }))
  }
)
