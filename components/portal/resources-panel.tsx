"use client"

import {
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Music,
  Trash2,
  Video,
} from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { deleteResource } from "@/app/actions/resources"
import { ConfirmActionButton } from "@/components/forms/confirm-action-button"
import { Badge } from "@/components/ui/badge"
import { TimeAgo } from "@/components/time-ago"
import { Button } from "@/components/ui/button"
import { DataTable } from "@/components/ui/data-table"
import { EmptyState } from "@/components/ui/empty-state"
import type { Resource } from "@/types/database"
import type { ResourceStorageType } from "@/types/enums"

function getResourceIcon(resource: Resource) {
  if (resource.storage_type === "link") return Link2
  if (resource.storage_type === "drive") return FolderOpen
  const ext = resource.storage_path?.split(".").pop()?.toLowerCase() ?? ""
  if (["png", "jpg", "jpeg", "webp", "gif"].includes(ext)) return ImageIcon
  if (["mp3", "wav", "m4a"].includes(ext)) return Music
  if (["mp4", "mov", "webm"].includes(ext)) return Video
  return FileText
}

function DeleteResourceAction({ resource }: { resource: Resource }) {
  return (
    <ConfirmActionButton
      trigger={
        <Button size="sm" variant="destructiveOutline">
          <Trash2 className="h-3.5 w-3.5" aria-hidden />
          Delete
        </Button>
      }
      title="Delete this resource?"
      description={`"${resource.title}" will no longer be available to anyone it was shared with${
        resource.storage_path ? ", and the uploaded file will be deleted" : ""
      }.`}
      confirmLabel="Delete"
      action={deleteResource}
      fields={{ id: resource.id }}
    />
  )
}

const TYPE_LABELS: Record<ResourceStorageType, string> = {
  supabase: "File",
  link: "Link",
  drive: "Drive",
}

export function ResourceTypeBadge({ resource }: { resource: Resource }) {
  return (
    <Badge variant="secondary" className="shrink-0">
      {TYPE_LABELS[resource.storage_type]}
    </Badge>
  )
}

export function OpenResourceButton({ resource }: { resource: Resource }) {
  if (resource.storage_type === "supabase") {
    return (
      <Button asChild size="sm" variant="outline">
        <a href={`/api/resources/${resource.id}/download`}>
          <Download className="h-3.5 w-3.5" aria-hidden />
          Download
        </a>
      </Button>
    )
  }
  return (
    <Button asChild size="sm" variant="outline">
      <a href={resource.url ?? undefined} target="_blank" rel="noreferrer">
        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
        Open
      </a>
    </Button>
  )
}

function audienceOf({ students, chapters }: Resource) {
  return students
    ? `${students.first_name} ${students.last_name}`
    : (chapters?.name ?? "Whole chapter")
}

function buildResourceColumns(deletableIds: string[]): ColumnDef<Resource>[] {
  return [
    {
      id: "resource",
      header: "Resource",
      accessorFn: (row) => `${row.title} ${row.description ?? ""}`,
      cell: ({ row }) => {
        const Icon = getResourceIcon(row.original)
        return (
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Icon className="h-4 w-4 text-primary" aria-hidden />
            </span>
            <div className="max-w-sm break-words md:min-w-40">
              <p className="font-medium text-foreground">{row.original.title}</p>
              {row.original.description ? (
                <p className="line-clamp-2 text-xs text-muted-foreground">
                  {row.original.description}
                </p>
              ) : null}
            </div>
          </div>
        )
      },
    },
    {
      id: "type",
      header: "Type",
      accessorFn: (row) => TYPE_LABELS[row.storage_type],
      enableGlobalFilter: false,
      cell: ({ row }) => <ResourceTypeBadge resource={row.original} />,
    },
    {
      id: "audience",
      header: "Who can see it",
      accessorFn: audienceOf,
    },
    {
      id: "added",
      header: "Added",
      accessorFn: (row) => row.created_at,
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          <TimeAgo at={row.original.created_at} />
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      enableGlobalFilter: false,
      cell: ({ row }) => (
        <div className="flex flex-wrap justify-end gap-2">
          <OpenResourceButton resource={row.original} />
          {deletableIds.includes(row.original.id) ? (
            <DeleteResourceAction resource={row.original} />
          ) : null}
        </div>
      ),
    },
  ]
}

export function ResourcesList({
  resources,
  deletableIds,
}: {
  resources: Resource[]
  /** Resources the viewer may delete. */
  deletableIds: string[]
}) {
  const columns = buildResourceColumns(deletableIds)

  return (
    <DataTable
      columns={columns}
      data={resources}
      searchPlaceholder="Search resources"
      emptyState={
        <EmptyState
          icon={<FolderOpen aria-hidden />}
          title="No resources yet"
          description="Sheet music, links, and files shared with your chapter will show up here."
        />
      }
    />
  )
}
