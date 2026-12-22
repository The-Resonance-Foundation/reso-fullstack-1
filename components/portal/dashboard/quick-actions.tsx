import Link from "next/link"
import {
  ArrowRight,
  Award,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Coins,
  FolderOpen,
  GraduationCap,
  HeartHandshake,
  Megaphone,
  MessageSquare,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Timer,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react"
import type { getDashboardContext } from "@/lib/auth/permissions"
import { routes } from "@/lib/routes"

type Viewer = Awaited<ReturnType<typeof getDashboardContext>>

type QuickAction = {
  label: string
  description: string
  href: string
  icon: LucideIcon
  show: boolean
}

const { portal } = routes

const actionsFor = (viewer: Viewer): QuickAction[] => [
  {
    label: "My students",
    description: "Add a student or check their status",
    href: portal.students,
    icon: GraduationCap,
    show: viewer.isParent,
  },
  {
    label: "Log practice",
    description: "Write down today's practice minutes",
    href: portal.practice,
    icon: Timer,
    show: viewer.isParent,
  },
  {
    label: "Assignments",
    description: "See homework from tutors",
    href: portal.assignments,
    icon: ClipboardList,
    show: viewer.isParent,
  },
  {
    label: "Students I teach",
    description: "Lessons, homework, and practice",
    href: portal.tutorStudents,
    icon: Users,
    show: viewer.isTutor,
  },
  {
    label: "Availability",
    description: "Set the times you can teach",
    href: portal.availability,
    icon: Clock,
    show: viewer.isTutor,
  },
  {
    label: "Log volunteer hours",
    description: "Send hours in for approval",
    href: portal.volunteerHours,
    icon: Clock,
    show: viewer.canLogVolunteerHours,
  },
  {
    label: "Certificates",
    description: "Download proof of your service",
    href: portal.volunteerCertificates,
    icon: Award,
    show: viewer.canLogVolunteerHours,
  },
  {
    label: "Messages",
    description: "Read and send messages",
    href: portal.messages,
    icon: MessageSquare,
    show: viewer.hasPortalRole,
  },
  {
    label: "Calendar",
    description: "Lessons and events in one place",
    href: portal.calendar,
    icon: CalendarDays,
    show: viewer.hasPortalRole,
  },
  {
    label: "Events",
    description: "RSVP to upcoming events",
    href: portal.events,
    icon: Sparkles,
    show: viewer.hasPortalRole,
  },
  {
    label: "Resources",
    description: "Sheet music and materials",
    href: portal.resources,
    icon: FolderOpen,
    show: viewer.hasPortalRole,
  },
  {
    label: "Applicants",
    description: "Review people who want to join",
    href: portal.applicants,
    icon: UserPlus,
    show: viewer.canReview,
  },
  {
    label: "Families",
    description: "Review new students",
    href: portal.admin.families,
    icon: HeartHandshake,
    show: viewer.canReview,
  },
  {
    label: "Volunteer approvals",
    description: "Check volunteer hours",
    href: portal.admin.volunteerHours,
    icon: CheckCircle2,
    show: viewer.canApproveVolunteerHours,
  },
  {
    label: "Post an announcement",
    description: "Share news with members",
    href: portal.admin.announcements,
    icon: Megaphone,
    show: viewer.canReview,
  },
  {
    label: "Roles",
    description: "Choose what members can do",
    href: portal.admin.roles,
    icon: ShieldCheck,
    show: viewer.canAssignRoles,
  },
  {
    label: "Chapters",
    description: "Add or edit chapters",
    href: portal.admin.chapters,
    icon: Building2,
    show: viewer.canManageChapters,
  },
  {
    label: "Donations",
    description: "See gifts and record new ones",
    href: portal.admin.donations,
    icon: Coins,
    show: viewer.canViewDonations,
  },
  {
    label: "Audit logs",
    description: "See who changed what",
    href: portal.admin.auditLogs,
    icon: ScrollText,
    show: viewer.canViewAuditLogs,
  },
  {
    label: "Message review",
    description: "Check that conversations are safe",
    href: portal.messagesAudit,
    icon: ClipboardCheck,
    show: viewer.canAuditMessages,
  },
]

export function QuickActions({ viewer }: { viewer: Viewer }) {
  const actions = actionsFor(viewer).filter((action) => action.show)
  if (!actions.length) return null

  return (
    <section aria-labelledby="quick-actions" className="space-y-3">
      <h2 id="quick-actions" className="text-lg font-semibold">
        Quick actions
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.map(({ label, description, href, icon: Icon }, index) => (
          <Link
            key={href}
            href={href}
            className="animate-fade-up group flex items-center gap-3.5 rounded-2xl bg-muted p-4 transition-all duration-200 hover:-translate-y-[3px] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ "--stagger-index": index } as React.CSSProperties}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-gold-soft transition-transform duration-200 group-hover:scale-110">
              <Icon className="h-[17px] w-[17px] text-primary" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{description}</span>
            </span>
            <ArrowRight
              aria-hidden
              className="h-4 w-4 shrink-0 text-muted-foreground opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
            />
          </Link>
        ))}
      </div>
    </section>
  )
}
