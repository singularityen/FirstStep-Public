import { useRef, useState } from "react"
import { motion } from "motion/react"
import { useLenis } from "lenis/react"
import { Button } from "@astryxdesign/core/Button"
import { World } from "@/components/World"
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"

const EXCUSES = [
  { text: "I'll start tomorrow", answer: "Tomorrow is the same ten minutes, only later." },
  { text: "It's not due for weeks", answer: "That is exactly why one piece today is cheap." },
  { text: "I work better under pressure", answer: "You work faster. Not better." },
  { text: "I don't know where to begin", answer: "Then the first piece is finding out where." },
  { text: "It has to be perfect", answer: "A rough piece can be fixed. A blank page cannot." },
  { text: "I need a whole free day", answer: "You need ten minutes. You have those." },
  { text: "I'm not in the mood", answer: "Mood shows up after you start, rarely before." },
  { text: "I'll do it all in one go", answer: "Big projects do not fit in one go. Pieces do." },
]

// The reasons to wait, as a list you cross out. Each one you strike shows its answer.
export function Excuses() {
  const root = useRef<HTMLElement>(null)
  const lenis = useLenis()
  const strikeEls = useRef<HTMLSpanElement[]>([])
  const strikeTl = useRef<gsap.core.Timeline | null>(null)
  const [struck, setStruck] = useState<Set<number>>(new Set())
  const left = EXCUSES.length - struck.size
  const flip = (i: number) => setStruck((s) => (s.has(i) ? (s.delete(i), new Set(s)) : new Set(s).add(i)))

  useGSAP(
    () => {
      const lines = gsap.utils.toArray<HTMLElement>(".head-strike")
      strikeEls.current = lines as unknown as HTMLSpanElement[]
      const tl = gsap.timeline({ paused: true })
      lines.forEach((l, i) => tl.to(l, { scaleX: 1, duration: 0.18, ease: "none" }, i * 0.08))
      strikeTl.current = tl

      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from(".ex-row", { x: -40, autoAlpha: 0, duration: 0.7, stagger: 0.06, ease: "power3.out", scrollTrigger: { trigger: ".ex-list", start: "top 80%", once: true } })
      })

      return () => {
        strikeTl.current?.kill()
      }
    },
    { scope: root },
  )

  return (
    <section ref={root} id="excuses" data-tone="light" className="relative isolate overflow-clip px-5 py-28 text-graphite md:px-10 md:py-44">
      <World kind="scribble" />
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <h2
          onMouseEnter={() => strikeTl.current?.play()}
          onMouseLeave={() => strikeTl.current?.reverse()}
          className="md:col-span-7"
        >
          <span className="rise display text-[clamp(2.5rem,1rem+4.4vw,5.5rem)]">
            {["Cross", "out", "your", "excuses."].map((w) => (
              <span key={w} className="relative inline-block overflow-visible">
                <span>{w}</span>
                <span
                  className="head-strike absolute top-[55%] -right-1 -left-1 h-[0.14em] origin-left bg-graphite"
                  style={{ transform: "scaleX(0)" }}
                />
                <span className="inline-block w-[0.25em]" />
              </span>
            ))}
          </span>
        </h2>
        <p aria-live="polite" className="text-lg font-semibold md:col-span-4 md:col-start-9 md:text-right md:text-xl">
          {left ? `Press one to strike it. ${left} still standing.` : "Nothing left standing."}
        </p>
      </div>

      <ul className="ex-list mt-14 grid gap-x-16 md:mt-20 md:grid-cols-2">
        {EXCUSES.map((e, i) => {
          const on = struck.has(i)
          return (
            <li key={e.text} className="ex-row">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => flip(i)}
                data-cursor={on ? "Undo" : "Strike"}
                className="group flex w-full gap-5 py-5 text-left outline-none focus-visible:bg-graphite/10"
              >
                <svg viewBox="0 0 20 20" aria-hidden className={cn("mt-2 size-5 shrink-0 transition-transform duration-300", on ? "fill-graphite/40" : "fill-graphite")}>
                  <path d="M0 20V10h10V0h10v20z" />
                </svg>
                <span className="grow">
                  <span className="relative inline-block text-2xl font-bold md:text-3xl">
                    <span className={cn("transition-colors", on && "text-graphite/45")}>{e.text}</span>
                    <motion.span
                      aria-hidden
                      initial={false}
                      animate={{ scaleX: on ? 1 : 0 }}
                      transition={{ type: "spring", stiffness: 260, damping: 26 }}
                      className="absolute top-[55%] -right-1 -left-1 h-[0.14em] origin-left bg-graphite"
                    />
                  </span>
                  <motion.span
                    initial={false}
                    animate={{ height: on ? "auto" : 0, opacity: on ? 1 : 0 }}
                    transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
                    className="block overflow-hidden text-lg font-medium"
                  >
                    <span className="block pt-2">{e.answer}</span>
                  </motion.span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      {!left && (
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="mt-14 flex flex-wrap items-center gap-6">
          <p className="display text-5xl md:text-7xl">So start.</p>
          <Button label="Go to my project" variant="primary" size="lg" onClick={() => lenis?.scrollTo("#bench", { offset: -40 })} data-cursor="Go" />
          <Button label="Bring them back" variant="ghost" size="lg" onClick={() => setStruck(new Set())} />
        </motion.div>
      )}
    </section>
  )
}
