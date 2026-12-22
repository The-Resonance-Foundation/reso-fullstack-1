import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coins,
  GraduationCap,
  Sparkles,
  Timer,
  Users,
} from "lucide-react"
import { StatCard } from "@/components/portal/dashboard/stat-card"
import type {
  AdminDashboardStats,
  ParentDashboardStats,
  TutorDashboardStats,
  VolunteerDashboardStats,
} from "@/lib/data/dashboard"
import type { DonationTotals } from "@/types/database"
import { countOf } from "@/lib/format/number"

type Tile = Omit<React.ComponentProps<typeof StatCard>, "index">

const adminTiles = (stats: AdminDashboardStats): Tile[] => [
  {
    label: "Active students",
    value: stats.activeStudents,
    icon: <GraduationCap aria-hidden />,
    hint: stats.pendingStudents
      ? `${stats.pendingStudents} waiting for review`
      : "None waiting for review",
  },
  {
    label: "Active tutors",
    value: stats.activeTutors,
    icon: <BookOpen aria-hidden />,
    hint: countOf(stats.activeVolunteers, "volunteer"),
  },
  {
    label: "Lessons next 7 days",
    value: stats.upcomingLessons7d,
    icon: <CalendarDays aria-hidden />,
  },
  {
    label: "Volunteer hours this month",
    value: Math.round(stats.volunteerHoursThisMonth),
    icon: <Clock aria-hidden />,
    hint: stats.pendingVolunteerHours
      ? `${stats.pendingVolunteerHours} waiting for approval`
      : "None waiting for approval",
  },
]

const donationTiles = (totals: DonationTotals): Tile[] => [
  {
    label: "Total raised",
    value: Math.round(totals.totalAmount),
    format: "currency",
    icon: <Coins aria-hidden />,
    hint: countOf(totals.completedCount, "donation"),
  },
  {
    label: "Raised last 30 days",
    value: Math.round(totals.last30DaysAmount),
    format: "currency",
    icon: <Sparkles aria-hidden />,
  },
]

const parentTiles = (stats: ParentDashboardStats): Tile[] => [
  {
    label: "My students",
    value: stats.activeStudents,
    icon: <GraduationCap aria-hidden />,
    hint: stats.pendingStudents ? `${stats.pendingStudents} waiting for approval` : undefined,
  },
  {
    label: "Upcoming lessons",
    value: stats.upcomingLessons,
    icon: <CalendarDays aria-hidden />,
  },
  {
    label: "Open assignments",
    value: stats.openAssignments,
    icon: <ClipboardList aria-hidden />,
  },
  {
    label: "Practice this week",
    value: stats.practiceMinutesThisWeek,
    format: "minutes",
    icon: <Timer aria-hidden />,
  },
]

const tutorTiles = (stats: TutorDashboardStats): Tile[] => [
  { label: "Students I teach", value: stats.assignedStudents, icon: <Users aria-hidden /> },
  { label: "Lessons this week", value: stats.lessonsThisWeek, icon: <BookOpen aria-hidden /> },
  {
    label: "Hours this month",
    value: stats.hoursThisMonth,
    icon: <Clock aria-hidden />,
  },
  {
    label: "Homework to review",
    value: stats.openAssignments,
    icon: <ClipboardCheck aria-hidden />,
  },
]

const volunteerTiles = (stats: VolunteerDashboardStats): Tile[] => [
  {
    label: "Approved hours this year",
    value: stats.approvedHoursThisYear,
    icon: <Clock aria-hidden />,
  },
  {
    label: "Hours waiting for approval",
    value: stats.pendingHours,
    icon: <CheckCircle2 aria-hidden />,
  },
  { label: "Certificates earned", value: stats.certificates, icon: <Award aria-hidden /> },
]

/** One tile per number, for whichever roles the viewer holds. */
export function StatTiles({
  admin,
  donations,
  parent,
  tutor,
  volunteer,
}: {
  admin: AdminDashboardStats | null
  donations: DonationTotals | null
  parent: ParentDashboardStats | null
  tutor: TutorDashboardStats | null
  volunteer: VolunteerDashboardStats | null
}) {
  const tiles = [
    ...(admin ? adminTiles(admin) : []),
    ...(donations ? donationTiles(donations) : []),
    ...(parent ? parentTiles(parent) : []),
    ...(tutor ? tutorTiles(tutor) : []),
    ...(volunteer ? volunteerTiles(volunteer) : []),
  ]
  if (!tiles.length) return null

  return (
    <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {tiles.map((tile, index) => (
        <StatCard key={tile.label} index={index} {...tile} />
      ))}
    </section>
  )
}
