export type PickerPerson = {
  id: string
  name: string
  /** Second line, also searched: an email, a role, an instrument. */
  detail?: string
  /** Heading this person is listed under. */
  group: string
  /** Puts a button above a long list that narrows it to people of this kind. */
  kind?: string
}

/** Up to this many people, everyone is simply listed. */
const SHORT_LIST = 12
const MOST_SHOWN = 50

function matches(person: PickerPerson, query: string) {
  const text = `${person.name} ${person.detail ?? ""}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export function groupPeople(people: PickerPerson[]) {
  const groups = new Map<string, PickerPerson[]>()
  for (const person of people) {
    const members = groups.get(person.group)
    if (members) members.push(person)
    else groups.set(person.group, [person])
  }
  return [...groups]
}

/** The first groups that fit in a short list, or the start of the first one. */
function closest(people: PickerPerson[]) {
  const shown: PickerPerson[] = []
  for (const [, members] of groupPeople(people)) {
    if (shown.length + members.length > SHORT_LIST) break
    shown.push(...members)
  }
  return shown.length ? shown : people.slice(0, SHORT_LIST)
}

/** The kinds in a list too long to show at once, with how many people each has. */
export function kindsOf(people: PickerPerson[]) {
  if (people.length <= SHORT_LIST) return []
  const counts = new Map<string, number>()
  for (const { kind } of people) {
    if (kind) counts.set(kind, (counts.get(kind) ?? 0) + 1)
  }
  return counts.size > 1 ? [...counts] : []
}

/** Who to list for what was typed and chosen, and how many more there are. */
export function narrowPeople(people: PickerPerson[], query: string, kind: string) {
  const found = people.filter(
    (person) => (!kind || person.kind === kind) && matches(person, query)
  )
  const untouched = !query && !kind && kindsOf(people).length > 0
  const shown = untouched ? closest(found) : found.slice(0, MOST_SHOWN)
  return { shown, hidden: found.length - shown.length }
}
