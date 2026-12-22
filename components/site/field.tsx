type FieldProps = {
  /** Shown above the field. */
  label: string
  /** Name in the email the team receives; must be listed in lib/site-forms.ts. */
  name: string
  optional?: boolean
  options?: readonly string[]
  multiline?: boolean
} & Pick<
  React.ComponentProps<"input">,
  "type" | "autoComplete" | "defaultValue" | "min" | "max" | "placeholder"
>

export function Field({ label, optional, options, multiline, ...props }: FieldProps) {
  const required = !optional
  const { name, defaultValue } = props
  return (
    <label className="rf-field">
      <span>
        {label}
        {optional && <small> (optional)</small>}
      </span>
      {options ? (
        <select name={name} required={required} defaultValue={defaultValue ?? ""}>
          <option value="">Choose one</option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      ) : multiline ? (
        <textarea name={name} required={required} rows={5} maxLength={5000} />
      ) : (
        <input required={required} maxLength={200} {...props} />
      )}
    </label>
  )
}
