import { useRef, useState } from "react"
import { World } from "@/components/World"
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"

// Dark to light, ending on the yellow of the clock: the order is in the colour.
const MOVES = [
  { title: "Name it", body: "Type the project and the day it is due. That is the whole setup, and the countdown starts from it.", pic: "/pics/school-desk-kolomna-local-museum.jpg", alt: "An old wooden school desk with a bench", look: "bg-graphite text-paper" },
  { title: "Break it down", body: "The tool asks one question at a time. You answer in your own words, and every piece on the list is one you wrote.", pic: "/pics/staircase-of-the-bgk-building-26620981474.jpg", alt: "A white modernist staircase seen from below", look: "bg-slate text-paper" },
  { title: "Pick one", body: "Not the whole project. One piece, small enough that you could start it in the next minute.", pic: "/pics/minimal-pencils-on-yellow-unsplash.jpg", alt: "Two pencils on yellow paper", look: "bg-steel text-graphite" },
  { title: "Run the clock", body: "Five, ten or fifteen minutes. Come back done, cross it off and pick the next one.", pic: "/pics/stopwatch-made-in-ussr.jpg", alt: "A mechanical stopwatch", look: "bg-pencil text-graphite" },
]

// Four panels in one row. On a wide screen the row holds still while you scroll and
// each panel opens in turn; clicking a panel opens it too. On a phone they stack.
export function HowItWorks() {
  const root = useRef<HTMLElement>(null)
  const [open, setOpen] = useState(0)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(`${MOTION_OK} and (min-width: 768px)`, () => {
        const st = ScrollTrigger.create({
          trigger: root.current,
          start: "top top",
          end: () => `+=${window.innerHeight * 2.2}`,
          pin: true,
          onUpdate: (self) => setOpen(Math.min(MOVES.length - 1, Math.floor(self.progress * MOVES.length))),
        })
        return () => st.kill()
      })
      mm.add(MOTION_OK, () => {
        gsap.from(".how-in", { y: 28, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 75%", once: true } })
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="how" data-tone="light" className="relative isolate flex flex-col justify-center overflow-clip px-5 py-24 text-graphite md:h-svh md:px-10 md:py-16">
      <World kind="grid" />
      <div className="grid gap-6 md:grid-cols-12">
        <h2 className="rise display text-[clamp(2.5rem,1rem+4.4vw,5.5rem)] md:col-span-6">Four moves, all yours.</h2>
        <p className="how-in self-end text-lg leading-relaxed md:col-span-5 md:col-start-8 md:text-xl">
          The tool never writes your plan. It asks, you answer, and the clock keeps you honest. This is the whole loop, and you repeat it until the project is done.
        </p>
      </div>
      <div className="how-in mt-10 flex flex-col md:mt-14 md:h-[min(32rem,56svh)] md:flex-row">
        {MOVES.map((m, i) => {
          const isOpen = open === i
          return (
            <button
              key={m.title}
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpen(i)}
              data-cursor={isOpen ? "" : "Open"}
              className={cn(
                "group relative flex min-h-16 overflow-hidden text-left transition-[flex-grow] duration-[450ms] ease-[cubic-bezier(.2,.8,.2,1)] outline-none focus-visible:ring-4 focus-visible:ring-graphite focus-visible:ring-inset md:min-h-0 md:basis-0",
                m.look,
                isOpen ? "grow-[7] md:grow-[7]" : "grow-[1]",
              )}
            >
              {/* Closed: the name reads upward along the bottom-left edge. */}
              <span className={cn("absolute bottom-5 left-5 hidden origin-bottom-left -rotate-90 translate-x-[1.2em] text-xl font-bold whitespace-nowrap transition-opacity md:block", isOpen && "opacity-0")}>
                {m.title}
              </span>
              <span className={cn("flex w-full flex-col gap-4 p-5 md:flex-row md:p-8", !isOpen && "max-md:pb-5 md:hidden")}>
                <span className="flex flex-col justify-between gap-6 md:w-1/2">
                  <span className="display text-4xl md:text-5xl">{m.title}</span>
                  <span className={cn("max-w-[36ch] text-lg leading-snug", !isOpen && "max-md:hidden")}>{m.body}</span>
                </span>
                <span className={cn("step-cut block aspect-[4/3] overflow-hidden md:aspect-auto md:w-1/2 [--riser:2rem] [--tread:4.5rem]", !isOpen && "max-md:hidden")}>
                  <img src={m.pic} alt={m.alt} width={700} height={525} loading="lazy" decoding="async" className="pic size-full" />
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
