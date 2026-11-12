import { Fragment, useRef } from "react"
import { QUESTIONS } from "@/lib/state"
import { cn } from "@/lib/utils"
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from "@/lib/gsap"

const ROWS = [
  ["What do you need to turn in?", ...QUESTIONS.slice(0, 2)],
  QUESTIONS.slice(2),
]

// Two bands of questions. They drift on their own; scrolling speeds them up
// and scrolling back up reverses them.
export function Marquee() {
  const root = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const bands = gsap.utils.toArray<HTMLElement>(".band").map((band, i) => {
          const tween = gsap.fromTo(
            band,
            { xPercent: i % 2 ? -50 : 0 },
            { xPercent: i % 2 ? 0 : -50, duration: 38, ease: "none", repeat: -1 },
          )
          // Start far from zero so the tween can also play backwards forever.
          return tween.totalTime(tween.duration() * 100)
        })
        // Fast scrolling also leans the letters, like they are being dragged.
        const lean = gsap.quickTo(".band", "skewX", { duration: 0.5, ease: "power3" })
        ScrollTrigger.create({
          onUpdate: (self) => {
            const dir = self.direction
            const boost = 1 + gsap.utils.clamp(0, 9, Math.abs(self.getVelocity()) / 250)
            lean(gsap.utils.clamp(-14, 14, self.getVelocity() / -160))
            gsap.to(bands, {
              timeScale: dir * boost,
              duration: 0.2,
              overwrite: true,
              onComplete: () => (lean(0), void gsap.to(bands, { timeScale: dir, duration: 1.2 })),
            })
          },
        })
      })
    },
    { scope: root },
  )

  return (
    <div ref={root} className="overflow-hidden border-y border-foreground/20 bg-ink/70 py-6 backdrop-blur-sm">
      {ROWS.map((row, r) => (
        <div key={r} className="band flex w-max motion-reduce:w-auto motion-reduce:flex-wrap">
          {[0, 1].map((copy) => (
            <p key={copy} aria-hidden={copy === 1} className={cn("flex shrink-0 items-center motion-reduce:flex-wrap", copy === 1 && "motion-reduce:hidden")}>
              {row.map((q) => (
                <Fragment key={q}>
                  <span className={cn("display px-5 py-2 text-[9vw] whitespace-nowrap transition-colors duration-200 hover:text-sky md:text-[5.5vw] motion-reduce:whitespace-normal", r === 1 && "outline-text hover:text-ember")}>
                    {q}
                  </span>
                  <span aria-hidden className={cn("size-[2.2vw] shrink-0 rounded-full", r === 1 ? "bg-ember" : "bg-sky")} />
                </Fragment>
              ))}
            </p>
          ))}
        </div>
      ))}
    </div>
  )
}
