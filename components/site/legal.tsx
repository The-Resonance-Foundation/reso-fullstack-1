type LegalPageProps = { title: string; updated: string; children: React.ReactNode }

export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <div className="rf-wrap rf-legal">
      <h1 className="rf-h2">{title}</h1>
      <p>Last updated: {updated}</p>
      {children}
    </div>
  )
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

const LEGAL_EMAIL = "administrator@theresonancefoundation.org"

export function LegalEmail() {
  return <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>
}
