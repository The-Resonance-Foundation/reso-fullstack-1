import Link from "next/link"
import { NoteMark } from "@/components/note-mark"
import { DashboardCard } from "@/components/portal/dashboard/dashboard-card"
import { LessonsPerWeekChart } from "@/components/portal/dashboard/lazy-charts"
import { NeedsAttention } from "@/components/portal/dashboard/needs-attention"
import type { AdminDashboardStats, WeeklyLessonPoint } from "@/lib/data/dashboard"
import { routes } from "@/lib/routes"

function ApplicationsCard({ count, chapterName }: { count: number; chapterName?: string }) {
  return (
    <Link
      href={routes.portal.applicants}
      className="promo-card on-navy animate-fade-up flex flex-col p-5"
    >
      <NoteMark className="pointer-events-none absolute -bottom-10 -right-4 w-36 opacity-15" />
      <span className="text-sm font-semibold text-primary">
        {chapterName ? `${chapterName} chapter` : "New applications"}
      </span>
      <span className="mt-2 text-xl font-bold leading-snug">
        {count === 1 ? "1 application" : `${count} applications`} waiting for review
      </span>
      <span className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Tutors, volunteers, and officers who want to join.
      </span>
      <span className="mt-auto pt-4">
        <span className="relative block rounded-full bg-gold px-4 py-2.5 text-center text-sm font-bold text-navy-deep">
          Review applicants
        </span>
      </span>
    </Link>
  )
}

/** What a chapter's leaders look at first: waiting work and lessons taught. */
export function ReviewSection({
  stats,
  lessonsPerWeek,
  chapterName,
  canApproveVolunteerHours,
}: {
  stats: AdminDashboardStats
  lessonsPerWeek: WeeklyLessonPoint[]
  chapterName?: string
  canApproveVolunteerHours: boolean
}) {
  const waiting = [
    {
      label: "Students to review",
      count: stats.pendingStudents,
      href: routes.portal.admin.families,
    },
    {
      label: "Applications to review",
      count: stats.pendingApplicants,
      href: routes.portal.applicants,
    },
    {
      label: "Volunteer hours to approve",
      count: canApproveVolunteerHours ? stats.pendingVolunteerHours : 0,
      href: routes.portal.admin.volunteerHours,
    },
  ].filter((item) => item.count > 0)

  return (
    <section className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
      {waiting.length ? <NeedsAttention items={waiting} /> : null}
      {stats.pendingApplicants ? (
        <ApplicationsCard count={stats.pendingApplicants} chapterName={chapterName} />
      ) : null}
      {lessonsPerWeek.length ? (
        <DashboardCard title="Lessons taught" description="Per week, last 8 weeks" isChart>
          <LessonsPerWeekChart data={lessonsPerWeek} />
        </DashboardCard>
      ) : null}
    </section>
  )
}
