import { useEffect, useRef, useState } from "react"
import { AnimatePresence, MotionConfig } from "motion/react"
import { ReactLenis, useLenis, type LenisRef } from "lenis/react"
import { Theme } from "@astryxdesign/core/theme"
import { Flex } from "componentry"
import { Cursor } from "@/components/Cursor"
import { CheckIn } from "@/components/CheckIn"
import { Excuses } from "@/components/Excuses"
import { Focus } from "@/components/Focus"
import { Hero } from "@/components/Hero"
import { HowItWorks } from "@/components/HowItWorks"
import { Marquee } from "@/components/Marquee"
import { Preloader, introSeen } from "@/components/Preloader"
import { Rail, useWhere } from "@/components/Rail"
import { Count, Magnetic } from "@/components/spring"
import { Statement } from "@/components/Statement"
import { ResetButton, Workbench } from "@/components/Workbench"
import { World } from "@/components/World"
import { cn } from "@/lib/utils"
import { gsap, ScrollTrigger, SplitText, useGSAP, MOTION_OK, motionOk } from "@/lib/gsap"
import { deliver } from "@/lib/deliver"
import { notes } from "@/lib/notify"
import { isoDay, load, pending, progress, save, step, type State } from "@/lib/state"
import { pencilTheme } from "@/lib/theme"

// Reading localStorage can throw (blocked cookies, sandboxed frames).
function storage() {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

// Lenis has to be mounted above this for the hook to find it.
function ScrollSync() {
  useLenis(ScrollTrigger.update)
  return null
}

const NAV = [
  { href: "#how", label: "How it works" },
  { href: "#excuses", label: "Excuses" },
]

const CREDITS = [
  { title: "Staircase of the BGK Building", by: "Bart Lumber", file: "Staircase_of_the_BGK_Building_(26620981474).jpg" },
  { title: "Minimal pencils on yellow", by: "Joanna Kosinska", file: "Minimal_pencils_on_yellow_(Unsplash).jpg" },
  { title: "Stopwatch made in USSR", by: "Liilia Moroz", file: "Stopwatch_made_in_USSR.jpg" },
  { title: "Manual scrollable wooden wall calendar", by: "Amitbalani", file: "Manual_scrollable_wooden_wall_calendar.jpg" },
  { title: "School desk, Kolomna local museum", by: "Лапоть", file: "School_desk_-_Kolomna_local_museum.jpg" },
]

const MARK = "First Step".split("")

export default function App() {
  const [state, setState] = useState<State>(() => load(storage()))
  const [saved, setSaved] = useState(true)
  // No intro when motion is reduced, when a timer is already running, or when it already played.
  const [ready, setReady] = useState(() => !motionOk() || !!state.timer || introSeen())
  // The check-in on screen: one the student opened, or else the oldest past day still unanswered.
  // A running clock comes first.
  const [asking, setAsking] = useState<string | null>(null)
  const [later, setLater] = useState(false) // "ask me later", for this visit
  const today = isoDay(Date.now())
  const overdue = pending(state, today).find((d) => d.date < today)
  const checking = step(state) === "test" && !state.timer ? (asking ?? (later ? undefined : overdue?.date)) : undefined
  const lenis = useRef<LenisRef>(null)
  const root = useRef<HTMLDivElement>(null)
  const where = useWhere()

  useEffect(() => setSaved(save(storage(), state)), [state])
  // After the intro, so the system's permission dialog does not cover it.
  useEffect(() => {
    if (ready) deliver(notes(state, Date.now()))
  }, [state, ready])

  // Lenis runs on GSAP's ticker so smooth scroll and ScrollTrigger share one clock.
  useEffect(() => {
    const tick = (time: number) => lenis.current?.lenis?.raf(time * 1000)
    gsap.ticker.add(tick)
    gsap.ticker.lagSmoothing(0)
    return () => gsap.ticker.remove(tick)
  }, [])

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.to(".scroll-bar", { scaleX: 1, ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } })

        // Section headings climb into place: each word rises in four hard steps, like stairs.
        const heads = gsap.utils.toArray<HTMLElement>(".rise").map((h) => {
          const split = SplitText.create(h, { type: "words", mask: "words", wordsClass: "cut" })
          gsap.from(split.words, { yPercent: 100, duration: 0.6, ease: "steps(4)", stagger: 0.07, scrollTrigger: { trigger: h, start: "top 85%", once: true } })
          return split
        })

        // The footer wordmark builds as a staircase, one block per letter.
        gsap.from(".mark-block", { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.05, ease: "power3.out", scrollTrigger: { trigger: ".foot", start: "top 80%", end: "bottom bottom", scrub: 0.6 } })

        return () => heads.forEach((s) => s.revert())
      })
      // The tool changes height as the student moves through it.
      let frame = 0
      const watch = new ResizeObserver(() => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => ScrollTrigger.refresh())
      })
      watch.observe(document.body)
      return () => (cancelAnimationFrame(frame), watch.disconnect())
    },
    { scope: root },
  )

  const { done, total } = progress(state)
  // Fixed chrome takes graphite over light sections and white over dark ones.
  const chrome = where.top === "dark" ? "text-paper" : "text-graphite"

  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={pencilTheme} mode="light">
        <ReactLenis root ref={lenis} options={{ autoRaf: false, anchors: { offset: -40 } }} />
        <ScrollSync />
        <div ref={root}>
          <Cursor />
          {!ready && <Preloader onDone={() => setReady(true)} />}
          <div aria-hidden className="scroll-bar fixed inset-x-0 top-0 z-[70] h-1 origin-left scale-x-0 bg-pencil" />

          <div inert={!!state.timer || !!checking}>
            <a href="#bench" className="sr-only bg-graphite px-4 py-2 font-bold text-paper focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[75]">
              Skip to your project
            </a>
            <header className={cn("pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-center justify-between gap-6 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-5 transition-colors duration-300 md:px-10", chrome)}>
              <Magnetic strength={0.2} className="pointer-events-auto">
                <a href="#top" className="flex items-center gap-2 text-xl font-extrabold tracking-tight" data-cursor="Top">
                  <svg viewBox="0 0 20 20" aria-hidden className="size-5 fill-current">
                    <path d="M0 20V10h10V0h10v20z" />
                  </svg>
                  First Step
                </a>
              </Magnetic>
              <nav aria-label="Main" className="pointer-events-auto flex items-center gap-6 text-[15px] font-semibold">
                {NAV.map((n) => (
                  <a key={n.href} href={n.href} className="hidden underline-offset-4 hover:underline md:inline">
                    {n.label}
                  </a>
                ))}
                <a
                  href="#bench"
                  data-cursor="Open"
                  className={cn("step-tip px-4 py-2.5 transition-[transform,background-color,color] duration-300 hover:-translate-y-0.5", where.top === "dark" ? "bg-pencil text-graphite" : "bg-graphite text-paper")}
                >
                  {state.project ? (
                    <span className="flex items-center gap-2">
                      <span className="max-w-28 truncate md:max-w-48">{state.project}</span>
                      <span className="tabular-nums">
                        <Count value={done} />/{total}
                      </span>
                    </span>
                  ) : (
                    "Start a project"
                  )}
                </a>
              </nav>
            </header>
            <Rail where={where} />

            <main>
              <Hero ready={ready} state={state} set={setState} />
              <Statement />
              <Marquee />
              <HowItWorks />
              <Excuses />
              {!saved && (
                <p role="alert" className="relative z-10 mx-5 bg-graphite p-4 font-semibold text-paper md:mx-10">
                  This browser would not save your project (storage is full or blocked). It will be gone if you reload.
                </p>
              )}
              <Workbench state={state} set={setState} ask={setAsking} />
            </main>

            <footer data-tone="dark" className="foot relative isolate overflow-clip px-5 pt-24 pb-[max(2.5rem,env(safe-area-inset-bottom))] text-paper md:px-10 md:pt-32">
              <World kind="foot" />
              {/* The name, built as a staircase: one block per letter, each a step higher. */}
              <div aria-label="First Step" role="img" className="flex h-[34svh] items-end gap-1 md:h-[44svh]">
                {MARK.map((ch, i) =>
                  ch === " " ? (
                    <span key={i} className="w-[2vw]" />
                  ) : (
                    <span
                      key={i}
                      aria-hidden
                      className={cn("mark-block flex flex-1 items-end justify-center pb-[2.4vw] transition-[translate] duration-300 hover:-translate-y-3", i > 5 ? "bg-pencil text-graphite" : "bg-paper text-graphite")}
                      style={{ height: `${40 + (i / (MARK.length - 1)) * 60}%` }}
                    >
                      <span className="display text-[8.5vw] leading-[0.8]">{ch}</span>
                    </span>
                  ),
                )}
              </div>
              <Flex className="mt-14 flex flex-wrap items-start justify-between gap-8">
                <p className="max-w-md text-lg">Your project stays in this browser. Nothing is sent anywhere, and nothing here writes the plan for you.</p>
                <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-2 text-[15px] font-semibold">
                  <a href="#top">Start</a>
                  <a href="#how">How it works</a>
                  <a href="#excuses">Excuses</a>
                  <a href="#bench">Your project</a>
                </nav>
                {state.project && (
                  <Theme theme={pencilTheme} mode="dark">
                    <ResetButton set={setState} label="Clear my project" />
                  </Theme>
                )}
              </Flex>
              <p className="mt-10 max-w-5xl text-[15px] text-steel">
                Pictures:{" "}
                {CREDITS.map((c, i) => (
                  <span key={c.file}>
                    <a className="underline underline-offset-2" href={`https://commons.wikimedia.org/wiki/File:${c.file}`}>
                      {c.title}
                    </a>{" "}
                    by {c.by}
                    {i < CREDITS.length - 1 ? ", " : ""}
                  </span>
                ))}
                . All CC0 via Wikimedia Commons.
              </p>
            </footer>
          </div>

          <AnimatePresence>{state.timer && <Focus key="focus" state={state} timer={state.timer} set={setState} />}</AnimatePresence>
          <AnimatePresence>
            {checking && (
              <CheckIn
                key={checking}
                state={state}
                date={checking}
                set={setState}
                close={(why) => {
                  setAsking(null)
                  if (why === "later") setLater(true)
                  if (why === "fix") lenis.current?.lenis?.scrollTo("#steps", { offset: -40 })
                }}
              />
            )}
          </AnimatePresence>
        </div>
      </Theme>
    </MotionConfig>
  )
}
