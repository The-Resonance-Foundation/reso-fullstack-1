import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { formatDate } from "@/lib/format/date"
import type { Applicant } from "@/types/database"
import { ROLE_LABELS } from "@/types/roles"

function detailsOf(applicant: Applicant): [string, string | null][] {
  return [
    ["Position", applicant.requested_role ? ROLE_LABELS[applicant.requested_role] : null],
    ["Chapter", applicant.chapters?.name ?? "Whole organization"],
    ["Email", applicant.email],
    ["Phone", applicant.phone],
    ["Instrument", applicant.instrument],
    ["Skill level", applicant.skill_level],
    ["Applied", formatDate(applicant.created_at)],
  ]
}

export function ApplicantDetailsDialog({ applicant }: { applicant: Applicant }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" aria-label={`View application from ${applicant.full_name}`}>
          View
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{applicant.full_name}</DialogTitle>
          <DialogDescription className="capitalize">{applicant.type} application</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
          {detailsOf(applicant).map(([label, value]) =>
            value ? (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words">{value}</dd>
              </div>
            ) : null
          )}
        </dl>
        <div className="space-y-2">
          <h3 className="text-sm font-semibold">What they wrote</h3>
          <p className="surface-inset whitespace-pre-line break-words p-4 text-sm leading-relaxed">
            {applicant.message || "They didn't add a message."}
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}
