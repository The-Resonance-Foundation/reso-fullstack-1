import type { Metadata } from "next"
import { ActivityFeed } from "@/components/portal/dashboard/activity-feed"
import { DashboardCard } from "@/components/portal/dashboard/dashboard-card"
import { FamilySection } from "@/components/portal/dashboard/family-section"
import { Greeting } from "@/components/portal/dashboard/greeting"
import { DonationsTrendChart } from "@/components/portal/dashboard/lazy-charts"
import { QuickActions } from "@/components/portal/dashboard/quick-actions"
import { ReviewSection } from "@/components/portal/dashboard/review-section"
import { StatTiles } from "@/components/portal/dashboard/stat-tiles"
import { UpcomingEvents } from "@/components/portal/dashboard/upcoming-events"
import { GuestOverview } from "@/components/portal/guest-overview"
import { NotificationEmailBanner } from "@/components/portal/notification-email-banner"
import { getDashboardContext } from "@/lib/auth/permissions"
import { getActiveChapters } from "@/lib/data/chapters"
import {
  getAdminDashboardStats,
  getDonationSeries,
  getLessonsPerWeek,
  getParentDashboardStats,
  getRecentActivity,
  getTutorDashboardStats,
  getUpcomingEventsBrief,
  getVolunteerDashboardStats,
} from "@/lib/data/dashboard"
import { getDonationTotalsForAdmin } from "@/lib/data/donations"
import { getStudentsForParent } from "@/lib/data/families"
import { getLessonsForUser } from "@/lib/data/lessons"

export const metadata: Metadata = {
  title: "Dashboard",
  description: "The Resonance Foundation member portal dashboard.",
}

/** People who also teach or run a chapter can see more lessons than their family's. */
async function getFamilyLessons() {
  const [lessons, children] = await Promise.all([getLessonsForUser(), getStudentsForParent()])
  const childIds = children.map((child) => child.id)
  return lessons.filter((lesson) => childIds.includes(lesson.student_id))
}

export default async function DashboardPage() {
  const viewer = await getDashboardContext()
  const { user, profile, roles, isParent, isTutor, canReview, canViewDonations } = viewer
  const isGuest = !viewer.hasPortalRole
  const chapterName = roles.find((role) => role.chapters?.name)?.chapters?.name

  const [
    guestChapters,
    adminStats,
    lessonsPerWeek,
    donationTotals,
    donationSeries,
    activity,
    parentStats,
    familyLessons,
    tutorStats,
    volunteerStats,
    upcomingEvents,
  ] = await Promise.all([
    isGuest ? getActiveChapters() : null,
    canReview ? getAdminDashboardStats() : null,
    canReview ? getLessonsPerWeek(8) : [],
    canViewDonations ? getDonationTotalsForAdmin() : null,
    canViewDonations ? getDonationSeries(12) : [],
    viewer.canViewAuditLogs ? getRecentActivity() : [],
    isParent ? getParentDashboardStats() : null,
    isParent ? getFamilyLessons() : [],
    isTutor ? getTutorDashboardStats() : null,
    viewer.isVolunteer && !isTutor ? getVolunteerDashboardStats() : null,
    isGuest ? [] : getUpcomingEventsBrief(3),
  ])

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8">
      <NotificationEmailBanner
        notificationEmail={profile?.notification_email ?? null}
        accountEmail={user.email ?? "your account email"}
      />

      <Greeting
        fullName={profile?.full_name}
        chapterName={chapterName}
        signedInAs={isGuest ? user.email : undefined}
      />

      {guestChapters ? (
        <GuestOverview chapters={guestChapters} initialNote={profile?.onboarding_note ?? null} />
      ) : null}

      <StatTiles
        admin={adminStats}
        donations={donationTotals}
        parent={parentStats}
        tutor={tutorStats}
        volunteer={volunteerStats}
      />

      {adminStats ? (
        <ReviewSection
          stats={adminStats}
          lessonsPerWeek={lessonsPerWeek}
          chapterName={chapterName}
          canApproveVolunteerHours={viewer.canApproveVolunteerHours}
        />
      ) : null}

      {donationSeries.length ? (
        <DashboardCard title="Donations" description="Monthly totals, last 12 months" isChart>
          <DonationsTrendChart data={donationSeries} />
        </DashboardCard>
      ) : null}

      {parentStats ? (
        <FamilySection practiceByDay={parentStats.practiceByDay} lessons={familyLessons} />
      ) : null}

      {upcomingEvents.length || activity.length ? (
        <section className="grid gap-4 lg:grid-cols-2">
          {upcomingEvents.length ? <UpcomingEvents events={upcomingEvents} /> : null}
          {activity.length ? (
            <DashboardCard title="Recent activity" description="The latest changes members made">
              <ActivityFeed items={activity} />
            </DashboardCard>
          ) : null}
        </section>
      ) : null}

      <QuickActions viewer={viewer} />
    </div>
  )
}
