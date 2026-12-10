import { useRef, useState, type ComponentProps, type CSSProperties, type FormEvent } from "react"
import { useLenis } from "lenis/react"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { ProgressBar } from "@astryxdesign/core/ProgressBar"
import { TextInput } from "@astryxdesign/core/TextInput"
import { World } from "@/components/World"
import type { Bench } from "@/components/Workbench"
import { gsap, SplitText, useGSAP, MOTION_OK } from "@/lib/gsap"
import { begin, daysLeft, dueLabel, progress } from "@/lib/state"

type Iso = NonNullable<ComponentProps<typeof DateInput>["value"]>
const today = () => new Date().toLocaleDateString("en-CA") as Iso

// First screen: the promise on the left, and on a yellow stage cut like a stair step,
// the real first question of the tool. Scrolling away opens the step until the yellow
// is the whole floor.
export function Hero({ ready, state, set }: Bench & { ready: boolean }) {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add({ ok: MOTION_OK, wide: "(min-width: 768px)" }, (ctx) => {
        const { ok, wide } = ctx.conditions!
        if (!ok) return
        const lines = SplitText.create(".hero-h", { type: "lines,words", mask: "lines", linesClass: "cut" })
        const intro = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } })
        intro
          .from(lines.lines, { yPercent: 105, duration: 1.1, stagger: 0.09 })
          .fromTo(".hero-stage", { "--T": "100%" }, { "--T": "40%", duration: 1.1, ease: "power4.inOut" }, 0.1)
          .from(".hero-ui", { scale: 1.12, yPercent: 30, autoAlpha: 0, duration: 1.1 }, 0.45)
          .from(".hero-in", { y: 24, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.5)
        if (ready) intro.play()

        // Each word climbs a step when the pointer touches it.
        const hop = (e: Event) => gsap.to(e.currentTarget, { y: "-0.14em", duration: 0.24, ease: "steps(3)", overwrite: true })
        const drop = (e: Event) => gsap.to(e.currentTarget, { y: 0, duration: 0.3, ease: "steps(3)", overwrite: true })
        lines.words.forEach((w) => (w.addEventListener("pointerenter", hop), w.addEventListener("pointerleave", drop)))

        // Desktop: the step opens out to the whole hero as it scrolls away.
        if (wide) {
          gsap.fromTo(
            ".hero-stage",
            { "--L": "38%", "--T": "40%", "--r": "3.5rem", "--tw": "11rem" },
            { "--L": "0%", "--T": "0%", "--r": "0rem", "--tw": "0rem", ease: "none", immediateRender: false, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom 30%", scrub: 0.4 } },
          )
          gsap.to(".hero-ui", { yPercent: -18, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.4 } })
        }

        return () => {
          lines.words.forEach((w) => (w.removeEventListener("pointerenter", hop), w.removeEventListener("pointerleave", drop)))
          lines.revert()
        }
      })
    },
    { scope: root, dependencies: [ready], revertOnUpdate: true },
  )

  return (
    <section ref={root} id="top" data-tone="light" className="relative isolate flex min-h-svh flex-col md:min-h-[max(100svh,46rem)] bg-paper pt-28 md:block md:pt-36">
      {/* Full width box over the stage: only the text itself takes the pointer, so the form under it stays clickable. */}
      <div className="pointer-events-none relative z-10 px-5 *:pointer-events-auto md:px-10 overflow-visible">
        <h1 className="hero-h display max-w-[11ch] text-[clamp(2.6rem,0.6rem+6.4vw,7.75rem)] text-balance text-graphite overflow-visible">Start before you feel ready.</h1>
        <p className="hero-in mt-8 max-w-[34ch] text-lg leading-snug md:max-w-[30vw] md:text-xl">
          First Step is a free planner for the big project you keep putting off, whether it is for school, work or yourself. Tell it the project and the due date, mark the days you can actually work, and write one small piece for each of those days, in your own words.
          <span className="mt-4 block">
            It never writes the plan for you. It asks what could get in the way and what you will do then, checks in on each day, and a ten-minute timer gets today's piece started. No account, and your plan stays in this browser.
          </span>
        </p>
      </div>

      <div
        className="hero-stage relative mt-10 min-h-[34rem] grow md:absolute md:inset-0 md:mt-0 max-md:step-cut"
        style={{ "--L": "38%", "--T": "40%", "--r": "3.5rem", "--tw": "11rem" } as CSSProperties}
      >
        <World kind="stage" />
        <div className="hero-ui relative z-10 p-4 pt-20 md:absolute md:top-[calc(40%+4.75rem)] md:left-[calc(69%-17rem)] md:p-0">
          <QuickStart state={state} set={set} />
        </div>
      </div>
    </section>
  )
}

// The tool's first two questions, asked right here. The answers go into the same saved
// project the workbench below uses.
function QuickStart({ state, set }: Bench) {
  const lenis = useLenis()
  const [project, setProject] = useState(state.project)
  const [due, setDue] = useState(state.due)
  // Straight to the step the student is on, not the section heading.
  const go = () => (lenis ? lenis.scrollTo("#steps", { offset: -40 }) : document.getElementById("steps")?.scrollIntoView())

  if (state.project) {
    const { done, total } = progress(state)
    return (
      <div data-ui className="step-tip w-full max-w-[34rem] bg-paper p-6 text-graphite md:w-[34rem] md:p-8">
        <p className="text-lg font-semibold">{state.project}</p>
        <p className="display mt-2 text-5xl md:text-6xl">{state.due ? dueLabel(state.due, Date.now()) : "No date yet"}</p>
        <div className="mt-6">
          <ProgressBar label={`${done} of ${total} pieces done`} value={done} max={Math.max(total, 1)} hasValueLabel formatValueLabel={() => `${done} of ${total}`} />
        </div>
        <Button label="Back to my project" variant="primary" size="lg" className="mt-6 w-full" onClick={go} data-cursor="Open" />
      </div>
    )
  }

  const days = due ? daysLeft(due, Date.now()) : null
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!project.trim() || !due) return
    set((s) => begin(s, project, due, Date.now()))
    go()
  }
  return (
    <form data-ui onSubmit={submit} className="step-tip grid w-full max-w-[34rem] gap-5 bg-paper p-6 text-graphite md:w-[34rem] md:p-8">
      <TextInput label="What's the project?" value={project} onChange={setProject} placeholder="Essay, portfolio, product launch" isRequired />
      <DateInput label="When is it due?" value={(due || undefined) as Iso | undefined} onChange={(v) => setDue(v ?? "")} min={today()} format="date_weekday" isRequired />
      <div aria-live="polite" className="flex min-h-14 items-end gap-3">
        {days !== null && (
          <>
            <span className="display text-5xl tabular-nums">{Math.max(days, 0)}</span>
            <span className="pb-1 text-lg leading-tight font-semibold">
              {days === 1 ? "day" : "days"} to go.
              <br />
              Ten minutes today counts.
            </span>
          </>
        )}
      </div>
      <Button label="Break it down" type="submit" variant="primary" size="lg" isDisabled={!project.trim() || !due} data-cursor="Go" />
    </form>
  )
}
