import { useRef } from "react"
import { Tilt } from "@/components/spring"
import { World } from "@/components/World"
import { cn } from "@/lib/utils"
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap"

const PANELS = [
  { title: "Name it", body: "Type the project and the day it's due. That is the whole setup.", look: "bg-cobalt text-white" },
  { title: "Break it down", body: "The app asks. You answer. Every piece on the list is one you wrote.", look: "bg-white text-ink" },
  { title: "Pick one", body: "Not the whole project. One piece, small enough to start right now.", look: "bg-flame text-ink" },
  { title: "Run the clock", body: "5, 10 or 15 minutes. Come back done and pick the next one.", look: "bg-ink text-white border-2 border-white" },
]

// On wide screens the section pins and scrolling deals the four cards onto a pile,
// each one landing on the last. On phones, or with reduced motion, it is a plain list.
export function HowItWorks() {
  const wrap = useRef<HTMLElement>(null)
  const count = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(`${MOTION_OK} and (min-width: 768px)`, () => {
        const cards = gsap.utils.toArray<HTMLElement>(".deck-card")
        const tl = gsap.timeline({
          defaults: { duration: 1, ease: "power2.out" },
          scrollTrigger: {
            trigger: wrap.current,
            pin: true,
            scrub: 0.6,
            start: "top top",
            end: () => `+=${window.innerHeight * 2.4}`,
            invalidateOnRefresh: true,
            onUpdate: (self) => (count.current!.textContent = String(1 + Math.round(self.progress * (cards.length - 1))).padStart(2, "0")),
          },
        })
        cards.forEach((card, i) => {
          if (!i) return
          tl.from(card, { yPercent: 130, rotation: i % 2 ? 16 : -16 }, i - 1)
            // Everything already on the pile shrinks back a step and fans out a little.
            .to(cards.slice(0, i), { scale: (j) => 1 - (i - j) * 0.06, y: (j) => -(i - j) * 30, rotation: (j) => (j % 2 ? 2.5 : -2.5) * (i - j) }, i - 1)
        })
      })
    },
    { scope: wrap },
  )

  return (
    <section ref={wrap} id="how" data-tone="dark" className="sheet flex flex-col justify-center px-5 py-24 md:h-svh md:px-10 md:py-0 motion-reduce:h-auto motion-reduce:py-24">
      <World kind="deck" />
      <div className="grid gap-10 md:grid-cols-[1fr_1.15fr] md:items-center md:gap-16">
        <div>
          <h2 className="rise vel display text-[13vw] md:text-[6.2vw]">Four moves. All yours.</h2>
          <p className="mt-6 hidden items-baseline gap-3 font-semibold text-muted-foreground md:motion-safe:flex">
            <span ref={count} className="display text-6xl text-flame tabular-nums">01</span> of 04. Keep scrolling to deal the next card.
          </p>
        </div>
        <div className="relative grid gap-5 md:motion-safe:block md:motion-safe:h-[62svh]">
          {PANELS.map((p, i) => (
            <div key={p.title} className="deck-card md:motion-safe:absolute md:motion-safe:inset-0">
              <Tilt max={6} className="h-full">
                <article data-cursor={`0${i + 1}`} className={cn("glare flex h-full min-h-64 flex-col justify-end overflow-hidden rounded-[2rem] p-8 shadow-[0_30px_80px_-20px_rgb(0_0_0/0.7)] md:p-12", p.look)}>
                  <span aria-hidden className="display absolute -top-3 right-5 text-[36vw] opacity-15 md:text-[17vw]">{i + 1}</span>
                  <h3 className="display text-5xl md:text-7xl">{p.title}</h3>
                  <p className="mt-4 max-w-sm text-lg font-medium text-pretty md:text-xl">{p.body}</p>
                </article>
              </Tilt>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
