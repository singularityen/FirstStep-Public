import { useEffect, useRef, useState } from "react"
import { AnimatePresence, MotionConfig } from "motion/react"
import { ReactLenis, useLenis, type LenisRef } from "lenis/react"
import { Theme } from "@astryxdesign/core/theme"
import { neutralTheme } from "@astryxdesign/theme-neutral/built"
import { Flex } from "componentry"
import { Cursor } from "@/components/Cursor"
import { Excuses } from "@/components/Excuses"
import { Focus } from "@/components/Focus"
import { Hero } from "@/components/Hero"
import { HowItWorks } from "@/components/HowItWorks"
import { Marquee } from "@/components/Marquee"
import { Preloader } from "@/components/Preloader"
import { Rail, useWhere } from "@/components/Rail"
import { Count, Magnetic } from "@/components/spring"
import { Statement } from "@/components/Statement"
import { ResetButton, Workbench } from "@/components/Workbench"
import { World } from "@/components/World"
import { cn } from "@/lib/utils"
import { gsap, ScrollTrigger, SplitText, useGSAP, MOTION_OK, motionOk, proximity } from "@/lib/gsap"
import { dueLabel, load, progress, save, step, type State } from "@/lib/state"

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

export default function App() {
  const [state, setState] = useState<State>(() => load(storage()))
  const [saved, setSaved] = useState(true)
  // No intro when motion is reduced, or when a timer is already running.
  const [ready, setReady] = useState(() => !motionOk() || !!state.timer)
  const lenis = useRef<LenisRef>(null)
  const root = useRef<HTMLDivElement>(null)
  const where = useWhere()

  useEffect(() => setSaved(save(storage(), state)), [state])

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

        // Section headings flip up into place, letter by letter.
        const heads = gsap.utils.toArray<HTMLElement>(".rise").map((h) => {
          const split = SplitText.create(h, { type: "words,chars" })
          gsap.from(split.chars, {
            rotationX: -95,
            yPercent: 45,
            autoAlpha: 0,
            transformPerspective: 700,
            transformOrigin: "50% 100%",
            duration: 0.9,
            ease: "back.out(1.6)",
            stagger: 0.025,
            scrollTrigger: { trigger: h, start: "top 86%", once: true },
          })
          return split
        })

        // Big type leans with scroll speed, then settles.
        const skew = gsap.quickTo(".vel", "skewY", { duration: 0.6, ease: "power3" })
        const settle = gsap.delayedCall(0.15, () => skew(0)).pause()
        ScrollTrigger.create({
          onUpdate: (self) => {
            skew(gsap.utils.clamp(-5, 5, self.getVelocity() / -450))
            settle.restart(true)
          },
        })

        // The footer wordmark climbs out of the floor, and its letters dodge the pointer.
        const mark = SplitText.create(".foot-mark", { type: "chars" })
        gsap.from(mark.chars, { yPercent: 115, stagger: 0.06, ease: "power3.out", scrollTrigger: { trigger: ".foot", start: "top 92%", end: "bottom bottom", scrub: 0.6 } })
        const off = proximity(root.current!.querySelector<HTMLElement>(".foot-mark")!, mark.chars)

        return () => (off(), mark.revert(), heads.forEach((s) => s.revert()))
      })
      // The tool changes height as the student moves through it.
      let frame = 0
      const watch = new ResizeObserver(() => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => ScrollTrigger.refresh())
      })
      watch.observe(document.body)
      return () => watch.disconnect()
    },
    { scope: root },
  )

  const current = step(state)
  const { done, total, percent } = progress(state)
  // Fixed chrome takes ink over light sections and white over the rest.
  const chrome = where.top === "light" ? "text-ink" : "text-white"

  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={neutralTheme} mode="dark">
        <ReactLenis root ref={lenis} options={{ autoRaf: false, anchors: true }} />
        <ScrollSync />
        <div ref={root}>
          <Cursor />
          {!ready && <Preloader onDone={() => setReady(true)} />}
          <div aria-hidden className={cn("scroll-bar fixed inset-x-0 top-0 z-[70] h-1.5 origin-left scale-x-0 bg-current transition-colors duration-300", chrome)} />

          <div inert={!!state.timer}>
            <a href="#bench" className="sr-only rounded-full bg-white px-4 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[75]">
              Skip to your project
            </a>
            <header className={cn("pointer-events-none fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-5 py-5 transition-colors duration-300 md:px-10", chrome)}>
              <Magnetic strength={0.25} className="pointer-events-auto">
                <a href="#top" className="display block text-xl" data-cursor="Top">
                  First Step
                </a>
              </Magnetic>
              {state.project && (
                <Magnetic strength={0.2} className="pointer-events-auto">
                  <a href="#bench" data-cursor="Open" className="flex items-center gap-3 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
                    <span className="max-w-32 truncate md:max-w-56">{state.project}</span>
                    <span className="text-flame tabular-nums"><Count value={percent} />%</span>
                    <span className="hidden text-muted-foreground sm:inline">{done}/{total} · {dueLabel(state.due, Date.now())}</span>
                  </a>
                </Magnetic>
              )}
            </header>
            <Rail where={where} />

            <main>
              <Hero ready={ready} started={current !== "setup"} />
              <Marquee />
              <Statement />
              <HowItWorks />
              <Excuses />
              {!saved && (
                <p role="alert" className="relative z-10 mx-5 rounded-2xl bg-white p-4 font-semibold text-ink md:mx-10">
                  This browser would not save your project (storage is full or blocked). It will be gone if you reload.
                </p>
              )}
              <Workbench state={state} set={setState} />
            </main>

            <footer data-tone="dark" className="foot sheet px-5 pt-16 md:px-10">
              <World kind="foot" />
              <Flex className="flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-md text-lg text-muted-foreground">
                  Your project stays in this browser. Nothing is sent anywhere, and nothing here writes the plan for you.
                </p>
                {state.project && <ResetButton set={setState} label="Clear my project" className="h-12 rounded-full px-6 font-semibold" />}
              </Flex>
              {/* Run the pointer through it. */}
              <p aria-hidden className="foot-mark vel display mt-16 text-center text-[14.5vw] leading-[0.8] whitespace-nowrap">First Step</p>
            </footer>
          </div>

          <AnimatePresence>
            {state.timer && <Focus key="focus" state={state} timer={state.timer} set={setState} />}
          </AnimatePresence>
        </div>
      </Theme>
    </MotionConfig>
  )
}
