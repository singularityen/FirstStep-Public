import { useEffect, useRef, useState } from "react"
import { MotionConfig } from "motion/react"
import { ReactLenis, useLenis, type LenisRef } from "lenis/react"
import "lenis/dist/lenis.css"
import { TooltipProvider } from "@/components/ui/tooltip"
import { Build } from "@/components/Build"
import { Hero } from "@/components/Hero"
import { IdeaGate } from "@/components/IdeaGate"
import { ProgressNav } from "@/components/ProgressNav"
import { Reflections } from "@/components/Reflections"
import { Section } from "@/components/Section"
import { Team } from "@/components/Team"
import { TestBoards } from "@/components/TestBoards"
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/gsap"
import { initialState, load, progress, save, type SectionId, type Workshop } from "@/lib/state"

// Private mode or blocked site data can make the localStorage getter throw.
const storage = (() => {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
})()

export default function App() {
  const [s, setS] = useState(() => load(storage))
  const [saveFailed, setSaveFailed] = useState(false)
  const [active, setActive] = useState<SectionId | null>(null)
  const lenisRef = useRef<LenisRef>(null)
  const root = useRef<HTMLDivElement>(null)

  // Save on every change so a closed tab never loses work.
  useEffect(() => setSaveFailed(!save(storage, s)), [s])

  const set = (patch: Partial<Workshop>) => setS((prev) => ({ ...prev, ...patch }))

  // Lenis runs on GSAP's clock so ScrollTrigger and smooth scroll agree on every frame.
  useEffect(() => {
    const tick = (t: number) => lenisRef.current?.lenis?.raf(t * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => {
      gsap.ticker.remove(tick)
      gsap.ticker.lagSmoothing(500, 33)
    }
  }, [])
  useLenis(ScrollTrigger.update)

  useGSAP(
    () => {
      for (const el of gsap.utils.toArray<HTMLElement>("[data-section]")) {
        const id = el.id as SectionId
        ScrollTrigger.create({
          trigger: el,
          start: "top 50%",
          end: "bottom 50%",
          onToggle: ({ isActive }) => setActive((prev) => (isActive ? id : prev === id ? null : prev)),
        })
      }

      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.set(".reveal", { autoAlpha: 0, y: 24 })
        ScrollTrigger.batch(".reveal", {
          start: "top 85%",
          once: true,
          onEnter: (els) =>
            gsap.to(els, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", overwrite: true }),
        })
      })

      // Uploaded photos change the page height, which moves every trigger below them.
      const ro = new ResizeObserver(() => ScrollTrigger.refresh())
      ro.observe(document.body)
      return () => ro.disconnect()
    },
    { scope: root },
  )

  const p = progress(s)
  const percent = Math.round((p.done / p.total) * 100)

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        <ReactLenis root ref={lenisRef} options={{ autoRaf: false, anchors: true }} />
        <div ref={root}>
          <ProgressNav active={active} sections={p.sections} percent={percent} onReset={() => setS(initialState())} />
          {saveFailed && (
            <p
              role="alert"
              className="fixed right-4 bottom-4 z-50 max-w-sm rounded-xl border border-ember/40 bg-background p-4 text-sm shadow-lg"
            >
              This browser is not saving your answers. Storage may be full or blocked. Try a smaller photo, or copy
              your notes somewhere safe.
            </p>
          )}
          <main>
            <Hero />
            <Section id="gate" index={1} eyebrow="Idea gate" title="Does your team have an idea?">
              <IdeaGate value={s.gate} onChange={(gate) => set({ gate })} />
            </Section>
            <Section
              id="team"
              index={2}
              eyebrow="Your team"
              title="Who are you building for?"
              description="Name your personas and write down what each one needs."
            >
              <Team value={s.personas} onChange={(personas) => set({ personas })} />
            </Section>
            <Section
              id="build"
              index={3}
              eyebrow="Build"
              title="Building your Prototype"
              description="Build a low fidelity prototype. Now it's time to build your prototype."
            >
              <Build value={s} onChange={set} />
            </Section>
            <Section
              id="test"
              index={4}
              eyebrow="Test"
              title="Testing your Prototype"
              description="Make your predictions, run two tests, and stick one observation on each note."
            >
              <TestBoards predictions={s.predictions} tests={s.tests} onChange={set} />
            </Section>
            <Section id="reflect" index={5} eyebrow="Reflect" title="Reflections">
              <Reflections
                value={s.reflections}
                onChange={(reflections) => set({ reflections })}
                done={p.done}
                total={p.total}
              />
            </Section>
          </main>
          <footer className="border-t border-border/60 px-4 py-10 text-center text-sm text-muted-foreground">
            <p>Everything you type saves in this browser only. Nothing is sent anywhere.</p>
            <p className="mt-2 text-xs opacity-70">
              Avatars by <a href="https://originkit.dev/avatars" target="_blank" rel="noreferrer" className="underline hover:text-foreground">OriginKit</a>
            </p>
          </footer>
        </div>
      </TooltipProvider>
    </MotionConfig>
  )
}
