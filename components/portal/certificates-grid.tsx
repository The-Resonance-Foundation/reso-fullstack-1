import { Award, Download, Eye } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { EmptyState } from "@/components/ui/empty-state"
import { formatDate, formatDateOnly } from "@/lib/format/date"
import { countHours } from "@/lib/volunteer/totals"
import type { Certificate } from "@/types/database"

export function CertificatesGrid({ certificates }: { certificates: Certificate[] }) {
  if (!certificates.length) {
    return (
      <EmptyState
        icon={<Award aria-hidden />}
        title="No certificates yet"
        description="You get a certificate when your chapter president or the organization approves your volunteer hours."
      />
    )
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {certificates.map((cert, index) => (
        <Card
          key={cert.id}
          className="animate-fade-up group relative overflow-hidden border-primary/15 bg-gradient-to-br from-primary/5 to-transparent p-5 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
          style={{ "--stagger-index": index } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 transition-transform duration-200 group-hover:scale-110">
              <Award className="h-5 w-5 text-primary" aria-hidden />
            </span>
            {cert.storage_path ? (
              <div className="flex flex-wrap justify-end gap-1.5">
                <Button asChild size="sm" variant="outline">
                  <a
                    href={`/api/certificates/${cert.id}/download?preview=1`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden />
                    Preview
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline">
                  <a href={`/api/certificates/${cert.id}/download`}>
                    <Download className="h-3.5 w-3.5" aria-hidden />
                    Download
                  </a>
                </Button>
              </div>
            ) : (
              <Badge variant="outline" className="text-muted-foreground">
                File not ready yet
              </Badge>
            )}
          </div>
          <div className="mt-4 space-y-1">
            <h3 className="truncate text-lg font-semibold">{cert.title}</h3>
            <p className="text-sm text-muted-foreground">
              {cert.chapters?.name ?? "Whole organization"} · {countHours(Number(cert.total_hours))}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatDateOnly(cert.period_start)}
              {cert.period_end === cert.period_start
                ? null
                : ` to ${formatDateOnly(cert.period_end)}`}
            </p>
            <p className="text-xs text-muted-foreground">
              Issued {formatDate(cert.issued_at)}
            </p>
          </div>
        </Card>
      ))}
    </div>
  )
}
