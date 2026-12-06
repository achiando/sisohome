import type { LegalPage } from "@/lib/legal-content"

/** Shared chrome for the static legal pages (terms / privacy / cookies). */
export function LegalPageView({ page }: { page: LegalPage }) {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand">
        Legal · version {page.version}
      </p>
      <h1 className="mb-2 mt-2 text-4xl font-bold">{page.title}</h1>
      <p className="mb-1 text-sm text-muted-foreground">
        Last updated {page.lastUpdated}
      </p>
      <p className="mb-8 text-lg text-muted-foreground">{page.intro}</p>

      <div className="space-y-8">
        {page.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="mb-3 text-xl font-semibold">{section.heading}</h2>
            {section.paragraphs.map((paragraph) => (
              <p
                key={paragraph}
                className="mb-3 leading-relaxed text-muted-foreground"
              >
                {paragraph}
              </p>
            ))}
            {section.bullets && (
              <ul className="list-disc space-y-2 pl-6 text-muted-foreground">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="leading-relaxed">
                    {bullet}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <p className="mt-12 rounded-xl bg-muted/50 p-4 text-sm text-muted-foreground">
        This page is a plain-language draft for Abilahome Electronics and is
        not legal advice. It should be reviewed by a qualified advocate before
        reliance.
      </p>
    </div>
  )
}
