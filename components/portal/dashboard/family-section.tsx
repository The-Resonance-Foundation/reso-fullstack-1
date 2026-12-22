import { DashboardCard } from "@/components/portal/dashboard/dashboard-card"
import { PracticeWeekChart } from "@/components/portal/dashboard/lazy-charts"
import { UpcomingLessonsSummary } from "@/components/portal/lessons/upcoming-lessons-summary"
import type { ParentDashboardStats } from "@/lib/data/dashboard"
import type { LessonWithTutor } from "@/types/database"

export function FamilySection({
  practiceByDay,
  lessons,
}: {
  practiceByDay: ParentDashboardStats["practiceByDay"]
  lessons: LessonWithTutor[]
}) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <DashboardCard
        title="Practice this week"
        description="Minutes a day, all your children"
        isChart
      >
        <PracticeWeekChart data={practiceByDay} />
      </DashboardCard>
      <DashboardCard title="Upcoming lessons" description="The next ones for your family">
        <UpcomingLessonsSummary lessons={lessons} />
      </DashboardCard>
    </section>
  )
}
