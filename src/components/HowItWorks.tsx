import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { World } from "@/components/World"
import { gsap, motionOk, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"

// Each open panel shows its move the way the intro does: the tool's question small, the answer
// typed out big. Examples only: the tool itself never fills anything in for you.
function useTyped(text: string, live: boolean) {
  const [n, setN] = useState(live ? 0 : text.length)
  useEffect(() => {
    if (!live || !motionOk()) return setN(text.length)
    setN(0)
    let i = 0
    let tick = 0
    const wait = window.setTimeout(() => {
      tick = window.setInterval(() => {
        setN(++i)
        if (i >= text.length) clearInterval(tick)
      }, 45)
    }, 350)
    return () => {
      clearTimeout(wait)
      clearInterval(tick)
    }
  }, [text, live])
  return text.slice(0, n)
}

function Answer({ q, a, live, mark }: { q: string; a: string; live: boolean; mark?: boolean }) {
  const typed = useTyped(a, live)
  const lit = mark && live && typed.length === a.length
  return (
    <div>
      <p className="text-base font-semibold opacity-70 md:text-lg">{q}</p>
      <p className="display mt-1 text-[clamp(2.25rem,1rem+2.6vw,3.5rem)]">
        <span className="sr-only">{a}</span>
        {/* The highlighter is the text's own background, as in the intro, so it follows the letters. */}
        <span
          aria-hidden
          className="transition-[background-size] duration-500 ease-out"
          style={mark ? { backgroundImage: "linear-gradient(var(--color-pencil), var(--color-pencil))", backgroundRepeat: "no-repeat", backgroundPosition: "0 88%", backgroundSize: `${lit ? 100 : 0}% 0.42em` } : undefined}
        >
          {typed}
        </span>
        <span aria-hidden className={cn("caret ml-[0.04em] inline-block h-[0.78em] w-[0.07em] translate-y-[0.06em] bg-current", !live && "invisible")} />
      </p>
    </div>
  )
}

// The site's staircase, one step per day of the week, yellow where you're available. Wednesday,
// the day being written, is outlined.
const WEEK = ["M", "T", "W", "T", "F", "S", "S"]
const SAFE = [true, false, true, true, false, true, false]
function Week({ live }: { live: boolean }) {
  return (
    <div aria-hidden className="mb-8 flex max-w-[22rem] items-end gap-1.5">
      {WEEK.map((d, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-2">
          <span
            className={cn("w-full transition-[height] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]", SAFE[i] ? "bg-pencil" : "bg-current/20", i === 2 && "outline-2 outline-offset-2 outline-current")}
            style={{ height: live ? `${0.75 + i * 0.55}rem` : "0.25rem", transitionDelay: live ? `${150 + i * 50}ms` : "0ms" }}
          />
          <span className="text-xs font-semibold opacity-70">{d}</span>
        </div>
      ))}
    </div>
  )
}

// A working timer: pick 5, 10 or 15 and it counts down while the panel is open.
function Clock({ live }: { live: boolean }) {
  const [minutes, setMinutes] = useState(10)
  const [left, setLeft] = useState(600)
  useEffect(() => setLeft(minutes * 60), [minutes, live])
  useEffect(() => {
    if (!live) return
    const id = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(id)
  }, [live, minutes])
  return (
    <div>
      <p className="text-base font-semibold opacity-70 md:text-lg">How long?</p>
      {/* The timer: one thin outline holding the countdown, with the lengths down its right edge. */}
      <div className="mt-2 flex border-2 border-current">
        <p className="display flex flex-1 items-center px-4 py-3 text-[clamp(3rem,1rem+4vw,5rem)] leading-none tabular-nums md:px-5" aria-label={`${Math.floor(left / 60)} minutes ${left % 60} seconds left`}>
          <AnimatePresence initial={false}>
            {left >= 600 && (
              <motion.span key="tens" exit={{ width: 0 }} transition={ROLL} className="block overflow-hidden">
                <Digit c={String(Math.floor(left / 600))} />
              </motion.span>
            )}
          </AnimatePresence>
          {[String(Math.floor(left / 60) % 10), ":", String(Math.floor((left % 60) / 10)), String(left % 10)].map((c, i) => (
            <Digit key={i} c={c} />
          ))}
        </p>
        <div role="group" aria-label="Minutes" className="flex flex-col border-l-2 border-current">
          {[5, 10, 15].map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={minutes === m}
              onClick={() => setMinutes(m)}
              className={cn("flex-1 px-4 text-sm font-bold tabular-nums outline-none not-first:border-t-2 not-first:border-current focus-visible:underline", minutes === m ? "bg-graphite text-pencil" : "hover:bg-graphite/10")}
            >
              {m} min
            </button>
          ))}
        </div>
      </div>
      {/* One step per minute, rising to the right. They start full and run out from the right:
          the top step drains over its minute, then the next one down. */}
      <div aria-hidden className="mt-3 flex h-12 items-end gap-1 md:h-14">
        {Array.from({ length: minutes }, (_, i) => (
          <span
            key={`${minutes}-${i}`}
            className="relative flex-1 bg-current/15 transition-[height] duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
            style={{ height: live ? `${12 + (88 * i) / (minutes - 1)}%` : "0.25rem", transitionDelay: live ? `${150 + i * 30}ms` : "0ms" }}
          >
            <span className="absolute inset-0 origin-bottom bg-current transition-transform duration-1000 ease-linear" style={{ transform: `scaleY(${Math.min(1, Math.max(0, left / 60 - i))})` }} />
          </span>
        ))}
      </div>
    </div>
  )
}

// The intro's tick: a changed character rolls in from above as the old one rolls out below.
const ROLL = { duration: 0.55, ease: [0.65, 0, 0.35, 1] } as const
function Digit({ c }: { c: string }) {
  return (
    <span aria-hidden className="relative block h-[1em] overflow-hidden whitespace-pre">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span key={c} initial={{ y: "-100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={ROLL} className="block">
          {c}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

// Dark to light, ending on the yellow of the clock: the order is in the colour.
const MOVES = [
  { title: "Name it", body: "Type the project and the day it is due. That is the whole setup, and the countdown starts from it.", pic: "/pics/school-desk-kolomna-local-museum.jpg", alt: "An old wooden school desk with a bench", look: "bg-graphite text-paper", demo: (live: boolean) => <Answer q="What's the project?" a="History essay" live={live} /> },
  {
    title: "Break it down",
    body: "Mark the days you're available and what keeps you busy on the rest. Then write one piece for each available day, in your own words.",
    pic: "/pics/staircase-of-the-bgk-building-26620981474.jpg",
    alt: "A white modernist staircase seen from below",
    look: "bg-slate text-paper",
    demo: (live: boolean) => (
      <>
        <Week live={live} />
        <Answer q="You're available Wednesday. What's the piece?" a="Outline the argument" live={live} />
      </>
    ),
  },
  { title: "Pick one", body: "Not the whole project. One piece, small enough to start in the next minute, with a plan for what could get in the way.", pic: "/pics/minimal-pencils-on-yellow-unsplash.jpg", alt: "Two pencils on yellow paper", look: "bg-steel text-graphite", demo: (live: boolean) => <Answer q="What could you finish today?" a="Find three sources" live={live} mark /> },
  { title: "Run the clock", body: "Five, ten or fifteen minutes. Come back done, cross it off and pick the next one. Try it here.", pic: "/pics/stopwatch-made-in-ussr.jpg", alt: "A mechanical stopwatch", look: "bg-pencil text-graphite", demo: (live: boolean) => <Clock live={live} /> },
]

// Four panels in one row. Hovering, clicking or tabbing to a panel opens it; the page scrolls
// past normally. Each open panel shows its move, a small example of that screen, and a photo.
// On a phone they stack and open on tap.
export function HowItWorks() {
  const root = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(0)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from(".how-in", { y: 28, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 75%", once: true } })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="how" data-tone="light" className="relative isolate overflow-clip px-5 py-24 text-graphite md:px-10 md:py-36">
      <World kind="grid" />
      <div className="grid gap-6 md:grid-cols-12">
        <h2 className="rise display text-[clamp(2.5rem,1rem+4.4vw,5.5rem)] md:col-span-6">Four moves, all yours.</h2>
        <p className="how-in self-end text-lg leading-relaxed md:col-span-5 md:col-start-8 md:text-xl">
          The tool never writes your plan. It asks, you answer, and the clock keeps you honest. This is the whole loop, and you repeat it until the project is done.
        </p>
      </div>
      <p className="how-in mt-10 flex items-center gap-2 text-sm font-semibold md:mt-14">
        <span aria-hidden className="size-2 bg-pencil" />
        <span className="hidden [@media(hover:hover)]:inline">Hover over a card to preview that step.</span>
        <span className="[@media(hover:hover)]:hidden">Tap a card to preview that step.</span>
      </p>
      <div className="how-in mt-4 flex flex-col md:h-[min(36rem,70svh)] md:flex-row">
        {MOVES.map((m, i) => {
          const isOpen = open === i
          return (
            <div
              key={m.title}
              onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
              className={cn(
                "relative flex overflow-hidden transition-[flex-grow] duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)] md:basis-0",
                m.look,
                isOpen ? "grow-[7]" : "grow-[1]",
              )}
            >
              {/* While closed, the whole panel is the button that opens it. */}
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`move-${i}`}
                onClick={() => setOpen(i)}
                onFocus={() => setOpen(i)}
                data-cursor={isOpen ? "" : "Open"}
                className={cn("absolute inset-0 z-10 text-left outline-none focus-visible:ring-4 focus-visible:ring-current focus-visible:ring-inset", isOpen && "pointer-events-none")}
              >
                <span className="sr-only">{m.title}</span>
                <span aria-hidden className={cn("absolute top-5 left-5 hidden text-sm font-bold tabular-nums transition-opacity md:block", isOpen && "opacity-0")}>
                  0{i + 1}
                </span>
                <span aria-hidden className={cn("absolute bottom-5 left-5 hidden origin-bottom-left -rotate-90 translate-x-[1.2em] text-xl font-bold whitespace-nowrap transition-opacity md:block", isOpen && "opacity-0")}>
                  {m.title}
                </span>
              </button>
              {/* Fixed at the open width, so nothing reflows while the panel grows; it fades in
                  once the panel is open. */}
              <div
                id={`move-${i}`}
                className={cn(
                  "flex w-full shrink-0 flex-col gap-6 p-5 transition-opacity md:w-[calc((100vw-5rem)*0.7)] md:flex-row md:gap-8 md:p-8",
                  isOpen ? "opacity-100 delay-150 duration-300" : "md:opacity-0 md:duration-100",
                )}
              >
                {/* Title and what it means up top; the example sits on the bottom edge, level with the photo. */}
                <div className="flex flex-col gap-4 md:w-1/2">
                  <p className="flex items-baseline gap-3">
                    <span className="text-sm font-bold tabular-nums opacity-70">0{i + 1} / 04</span>
                    <span className="display text-4xl md:text-5xl">{m.title}</span>
                  </p>
                  <p className={cn("max-w-[40ch] text-lg leading-snug", !isOpen && "max-md:hidden")}>{m.body}</p>
                  <div className={cn("mt-4 md:mt-auto", !isOpen && "max-md:hidden")}>{m.demo(isOpen)}</div>
                </div>
                <div className={cn("step-cut block aspect-[4/3] overflow-hidden md:aspect-auto md:w-1/2 [--riser:2rem] [--tread:4.5rem]", !isOpen && "max-md:hidden")}>
                  <img src={m.pic} alt={m.alt} width={700} height={525} loading="lazy" decoding="async" className="pic size-full" />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
