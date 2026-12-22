"use client"

import { useState } from "react"
import { UserPlus } from "lucide-react"
import { assignUserRole } from "@/app/actions/admin"
import { FormFieldError } from "@/components/forms/form-field-error"
import { useFormAction } from "@/components/forms/use-form-action"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { PeoplePicker, type PickerPerson } from "@/components/ui/people-picker"
import { Spinner } from "@/components/ui/spinner"
import { canAssignRole, isAdmin, isChapterRole, type HeldRole } from "@/lib/auth/role-rules"
import type { Chapter } from "@/types/database"
import type { PortalMember } from "@/lib/data/members"
import { APP_ROLES, type AppRole } from "@/types/enums"
import { ROLE_LABELS } from "@/types/roles"

/** Chapter leaders don't see roles held elsewhere, so don't claim there are none. */
export const noRoleLabel = (viewerRoles: HeldRole[]) =>
  isAdmin(viewerRoles) ? "No role yet" : "No role in your chapter"

/** People without a role come first: they are usually who you're here for. */
function toPeople(members: PortalMember[], viewerRoles: HeldRole[]): PickerPerson[] {
  const rank = ({ currentRoles: [role] }: PortalMember) => (role ? APP_ROLES.indexOf(role) : -1)
  return members
    .toSorted((a, b) => rank(a) - rank(b) || a.fullName.localeCompare(b.fullName))
    .map(({ userId, fullName, email, currentRoles: [role] }) => ({
      id: userId,
      name: fullName,
      detail: email,
      group: role ? ROLE_LABELS[role] : noRoleLabel(viewerRoles),
    }))
}

type AssignRoleDialogProps = {
  chapters: Chapter[]
  members: PortalMember[]
  /** Decides which roles the form offers. */
  viewerRoles: HeldRole[]
  /** Render a custom trigger (e.g. for an empty-state CTA). Defaults to a primary button. */
  trigger?: React.ReactNode
}

export function AssignRoleDialog({
  chapters,
  members,
  viewerRoles,
  trigger,
}: AssignRoleDialogProps) {
  const [open, setOpen] = useState(false)
  const [userId, setUserId] = useState("")
  const [role, setRole] = useState<AppRole | "">("")
  const assignableRoles = APP_ROLES.filter((option) =>
    isChapterRole(option)
      ? chapters.some((chapter) => canAssignRole(viewerRoles, option, chapter.id))
      : canAssignRole(viewerRoles, option, null)
  )
  const needsChapter = role !== "" && isChapterRole(role)

  function clear() {
    setUserId("")
    setRole("")
  }

  const { state, pending, onSubmit } = useFormAction(assignUserRole, {
    onSuccess: () => {
      setOpen(false)
      clear()
    },
  })

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) clear()
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button>
            <UserPlus className="h-4 w-4" aria-hidden />
            Assign role
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign a role</DialogTitle>
          <DialogDescription>
            Choose a person, then the role they should have.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="space-y-2">
            <PeoplePicker
              label="Person"
              name="userId"
              placeholder="Search by name or email"
              people={toPeople(members, viewerRoles)}
              value={userId}
              onChange={setUserId}
            />
            <FormFieldError errors={state?.errors?.userId} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="role">Role</Label>
            <Select
              name="role"
              required
              value={role}
              onValueChange={(value) => setRole(value as AppRole)}
            >
              <SelectTrigger id="role">
                <SelectValue placeholder="Select role" />
              </SelectTrigger>
              <SelectContent>
                {assignableRoles.map((assignableRole) => (
                  <SelectItem key={assignableRole} value={assignableRole}>
                    {ROLE_LABELS[assignableRole]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormFieldError errors={state?.errors?.role} />
          </div>

          {needsChapter ? (
            <div className="space-y-2">
              <Label htmlFor="chapterId">Chapter</Label>
              <Select name="chapterId" required>
                <SelectTrigger id="chapterId">
                  <SelectValue placeholder="Select chapter" />
                </SelectTrigger>
                <SelectContent>
                  {chapters.map((chapter) => (
                    <SelectItem key={chapter.id} value={chapter.id}>
                      {chapter.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormFieldError errors={state?.errors?.chapterId} />
            </div>
          ) : null}

          <DialogFooter>
            <Button type="submit" disabled={pending || !userId || !role}>
              {pending ? <Spinner size="sm" /> : null}
              {pending ? "Assigning..." : "Assign role"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
