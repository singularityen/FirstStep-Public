import type { ReactNode } from "react"

type Props = {
  id: string
  index: number
  eyebrow: string
  title: string
  description?: string
  children: ReactNode
}

export function Section({ id, index, eyebrow, title, description, children }: Props) {
  return (
    <section id={id} data-section className="scroll-mt-24 border-t border-border/60 px-4 py-24 sm:px-6 md:py-32">
      <div className="mx-auto max-w-5xl">
        <header className="reveal mb-12 max-w-2xl">
          <p className="mb-4 text-xs font-medium tracking-[0.2em] text-muted-foreground uppercase tabular-nums">
            {String(index).padStart(2, "0")} / {eyebrow}
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-5xl">{title}</h2>
          {description && <p className="mt-4 text-lg text-pretty text-muted-foreground">{description}</p>}
        </header>
        {children}
      </div>
    </section>
  )
}
