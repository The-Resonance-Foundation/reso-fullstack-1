/** The foundation's music-note logo. Takes the color of the text around it. */
export function NoteMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 150 192" aria-hidden="true">
      <circle cx="46" cy="150" r="30" fill="none" stroke="currentColor" strokeWidth="20" />
      <path
        d="M66 150 V2 C98 5 124 17 146 36 L131 51 C117 39 102 31 86 26 V150 Z"
        fill="currentColor"
      />
    </svg>
  )
}
