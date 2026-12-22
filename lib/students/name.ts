/** The first word is the first name; everything after it is the last name. */
export function splitStudentName(name: string) {
  const [first_name, ...rest] = name.trim().split(/\s+/)
  return { first_name, last_name: rest.join(" ") }
}
