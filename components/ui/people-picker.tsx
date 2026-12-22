"use client"

import { useId, useState } from "react"
import { Search } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  groupPeople,
  kindsOf,
  narrowPeople,
  type PickerPerson,
} from "@/components/ui/people-picker-options"
import { cn, initials } from "@/lib/utils"

export type { PickerPerson }

type PeoplePickerProps = {
  people: PickerPerson[]
  /** The chosen person's id, or "" when nobody is chosen. */
  value: string
  onChange: (id: string) => void
  /** Submits the chosen id with the surrounding form. */
  name?: string
  label: string
  placeholder?: string
  autoFocus?: boolean
}

function PersonSummary({ person }: { person: PickerPerson }) {
  return (
    <>
      <Avatar className="h-8 w-8">
        <AvatarFallback className="text-xs">{initials(person.name)}</AvatarFallback>
      </Avatar>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{person.name}</span>
        {person.detail ? (
          <span className="block truncate text-xs text-muted-foreground">{person.detail}</span>
        ) : null}
      </span>
    </>
  )
}

/** Searchable list for choosing one person. */
export function PeoplePicker({
  people,
  value,
  onChange,
  name,
  label,
  placeholder = "Search by name",
  autoFocus = false,
}: PeoplePickerProps) {
  const inputId = useId()
  const listId = useId()
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState("")
  const [activeId, setActiveId] = useState("")
  // Once someone has picked, focus follows them between the two states.
  const [touched, setTouched] = useState(false)

  const selected = people.find((person) => person.id === value)
  const kinds = kindsOf(people)
  const { shown, hidden } = narrowPeople(people, query.trim(), kind)
  const groups = groupPeople(shown)
  const options = groups.flatMap(([, members]) => members)
  // While someone is typing, the top match is ready for Enter.
  const active =
    options.find((person) => person.id === activeId) ?? (query.trim() ? options[0] : undefined)
  const optionId = (id: string) => `${listId}-${id}`

  function activate(index: number) {
    const person = options[index]
    if (!person) return
    setActiveId(person.id)
    document.getElementById(optionId(person.id))?.scrollIntoView({ block: "nearest" })
  }

  function choose(id: string) {
    setTouched(true)
    setQuery("")
    setActiveId("")
    onChange(id)
  }

  function onKeyDown(event: React.KeyboardEvent) {
    const last = options.length - 1
    const activeIndex = active ? options.indexOf(active) : -1
    const targets: Record<string, number> = {
      ArrowDown: activeIndex === last ? 0 : activeIndex + 1,
      ArrowUp: activeIndex <= 0 ? last : activeIndex - 1,
      Home: 0,
      End: last,
    }
    if (event.key in targets) {
      event.preventDefault()
      activate(targets[event.key])
    } else if (event.key === "Enter") {
      // Enter picks a person here; it must not submit the form.
      event.preventDefault()
      if (active) choose(active.id)
    }
  }

  if (selected) {
    return (
      <div className="space-y-2">
        <p className="text-sm font-medium leading-none">{label}</p>
        <div className="field-control flex items-center gap-3 px-3 py-2">
          <PersonSummary person={selected} />
          <Button
            type="button"
            size="sm"
            variant="outline"
            autoFocus={touched}
            onClick={() => choose("")}
            aria-label={`Change ${label.toLowerCase()}, now ${selected.name}`}
          >
            Change
          </Button>
        </div>
        {name ? <input type="hidden" name={name} value={value} /> : null}
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={inputId}>{label}</Label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        />
        <Input
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active ? optionId(active.id) : undefined}
          autoComplete="off"
          autoFocus={autoFocus || touched}
          value={query}
          placeholder={placeholder}
          onKeyDown={onKeyDown}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveId("")
          }}
          className="pl-9"
        />
      </div>
      {kinds.length ? (
        <div role="group" aria-label="Show only" className="flex flex-wrap gap-1.5">
          {kinds.map(([name, count]) => (
            <button
              key={name}
              type="button"
              aria-pressed={kind === name}
              onClick={() => {
                setKind(kind === name ? "" : name)
                setActiveId("")
              }}
              className={cn(
                "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                kind === name
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-foreground hover:bg-accent"
              )}
            >
              {name} {count}
            </button>
          ))}
        </div>
      ) : null}
      <div className="max-h-[max(16rem,40dvh)] overflow-y-auto overscroll-contain rounded-xl border border-border bg-card p-1">
        <div id={listId} role="listbox" aria-label={label}>
          {groups.map(([group, members], index) => (
            <div key={group} role="group" aria-labelledby={`${listId}-group-${index}`}>
              <p
                id={`${listId}-group-${index}`}
                className="px-2 pb-1 pt-2 text-xs font-semibold text-muted-foreground"
              >
                {group}
              </p>
              {members.map((person) => (
                <div
                  key={person.id}
                  id={optionId(person.id)}
                  role="option"
                  aria-selected={person === active}
                  onMouseMove={() => setActiveId(person.id)}
                  onClick={() => choose(person.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2",
                    person === active && "bg-accent"
                  )}
                >
                  <PersonSummary person={person} />
                </div>
              ))}
            </div>
          ))}
        </div>
        {options.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">No one matches</p>
        ) : null}
        {hidden ? (
          <p className="px-2 py-2 text-xs text-muted-foreground">
            {hidden} more. {kinds.length && !kind ? "Choose a group above or type" : "Type"} a name
            to find {hidden === 1 ? "them" : "someone"}.
          </p>
        ) : null}
      </div>
      <p role="status" className="sr-only">
        {options.length === 1 ? "1 person" : `${options.length || "No"} people`}
      </p>
    </div>
  )
}
