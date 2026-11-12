import { useEffect, useRef, useState } from "react"
import { AnimatePresence, MotionConfig } from "motion/react"
import { ReactLenis, useLenis, type LenisRef } from "lenis/react"
import { Theme } from "@astryxdesign/core/theme"
import { neutralTheme } from "@astryxdesign/theme-neutral/built"
import { Flex } from "componentry"
import { SectionSky } from "@/components/SectionSky"
import { Cursor } from "@/components/Cursor"
import { Excuses } from "@/components/Excuses"
import { Focus } from "@/components/Focus"
import { Hero } from "@/components/Hero"
import { HowItWorks } from "@/components/HowItWorks"
import { Marquee } from "@/components/Marquee"
import { Preloader } from "@/components/Preloader"
import { Count, Magnetic } from "@/components/spring"
import { Statement } from "@/components/Statement"
import { ResetButton, Workbench } from "@/components/Workbench"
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
        // Section headings come in letter by letter, like the hero.
        const splits = gsap.utils.toArray<HTMLElement>(".rise").map((h) => {
          const split = SplitText.create(h, { type: "words,chars" })
          gsap.from(split.chars, { yPercent: 70, rotation: 8, autoAlpha: 0, duration: 0.8, ease: "power4.out", stagger: 0.02, scrollTrigger: { trigger: h, start: "top 88%", once: true } })
          return split
        })
        const off = proximity(root.current!.querySelector<HTMLElement>(".foot-mark")!, splits.at(-1)!.chars)
        gsap.set(".reveal", { autoAlpha: 0, y: 60 })
        ScrollTrigger.batch(".reveal", {
          start: "top 88%",
          once: true,
          onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 0.9, ease: "power3.out", stagger: 0.12 }),
        })
        return () => (off(), splits.forEach((s) => s.revert()))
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

  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={neutralTheme} mode="dark">
        <ReactLenis root ref={lenis} options={{ autoRaf: false, anchors: true }} />
        <ScrollSync />
        <div ref={root}>
          <Cursor />
          {!ready && <Preloader onDone={() => setReady(true)} />}
          <div aria-hidden className="scroll-bar fixed inset-x-0 top-0 z-[70] h-1 origin-left scale-x-0 sunrise" />

          <div inert={!!state.timer}>
            <a href="#bench" className="sr-only rounded-full bg-sky px-4 py-2 font-bold text-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[75]">
              Skip to your project
            </a>
            <header className="fixed inset-x-0 top-0 z-[60] flex items-center justify-between px-5 py-5 md:px-10">
              <Magnetic strength={0.25}>
                <a href="#top" className="display block text-xl" data-cursor="Top">
                  First<span className="text-sky">Step</span>
                </a>
              </Magnetic>
              {state.project && (
                <Magnetic strength={0.2}>
                  <a href="#bench" data-cursor="Open" className="flex items-center gap-3 rounded-full border-2 border-foreground/25 bg-ink/80 px-4 py-2 text-sm font-semibold backdrop-blur-md">
                    <span className="max-w-32 truncate md:max-w-56">{state.project}</span>
                    <span className="text-sky tabular-nums"><Count value={percent} />%</span>
                    <span className="hidden text-muted-foreground sm:inline">{done}/{total} · {dueLabel(state.due, Date.now())}</span>
                  </a>
                </Magnetic>
              )}
            </header>

            <main>
              <Hero ready={ready} started={current !== "setup"} />
              <Marquee />
              <Statement />
              <HowItWorks />
              <Excuses />
              {!saved && (
                <p role="alert" className="mx-5 rounded-2xl bg-hot p-4 font-semibold text-ink md:mx-10">
                  This browser would not save your project (storage is full or blocked). It will be gone if you reload.
                </p>
              )}
              <Workbench state={state} set={setState} />
            </main>

            <footer className="reveal relative isolate overflow-hidden border-t border-foreground/20 px-5 pt-10 pb-6 md:px-10">
              <SectionSky sky="dusk" />
              {/* Run the pointer over it. */}
              <p aria-hidden className="foot-mark rise display mb-8 text-center text-[14.5vw] whitespace-nowrap">First Step</p>
              <Flex className="flex flex-wrap items-center justify-between gap-4">
                <p className="max-w-md text-muted-foreground">
                  Your project stays in this browser. Nothing is sent anywhere, and nothing here writes the plan for you.
                </p>
                {state.project && <ResetButton set={setState} label="Clear my project" className="h-12 rounded-full px-6 font-semibold" />}
              </Flex>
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
