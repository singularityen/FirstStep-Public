import { Fragment, useRef } from "react"
import { QUESTIONS } from "@/lib/state"
import { cn } from "@/lib/utils"
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from "@/lib/gsap"

const ROWS = [
  ["What do you need to turn in?", ...QUESTIONS.slice(0, 2)],
  QUESTIONS.slice(2),
]

// Two ribbons of questions that cross each other like tape. They drift on their own;
// scrolling speeds them up, scrolling back reverses them, and fast scrolling leans the letters.
export function Marquee() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const bands = gsap.utils.toArray<HTMLElement>(".band").map((band, i) => {
          const tween = gsap.fromTo(
            band,
            { xPercent: i % 2 ? -50 : 0 },
            { xPercent: i % 2 ? 0 : -50, duration: 34, ease: "none", repeat: -1 },
          )
          // Start far from zero so the tween can also play backwards forever.
          return tween.totalTime(tween.duration() * 100)
        })
        const lean = gsap.quickTo(".band", "skewX", { duration: 0.5, ease: "power3" })
        ScrollTrigger.create({
          onUpdate: (self) => {
            const dir = self.direction
            const boost = 1 + gsap.utils.clamp(0, 9, Math.abs(self.getVelocity()) / 250)
            lean(gsap.utils.clamp(-16, 16, self.getVelocity() / -140))
            gsap.to(bands, {
              timeScale: dir * boost,
              duration: 0.2,
              overwrite: true,
              onComplete: () => (lean(0), void gsap.to(bands, { timeScale: dir, duration: 1.2 })),
            })
          },
        })
        // The ribbons swing from crossed to nearly flat as the section passes.
        gsap.utils.toArray<HTMLElement>(".ribbon").forEach((ribbon, i) =>
          gsap.fromTo(
            ribbon,
            { rotation: i ? 7 : -7 },
            { rotation: i ? -2 : 2, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } },
          ),
        )
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} data-tone="dark" className="sheet bg-ink py-24 md:py-36">
      {ROWS.map((row, r) => (
        <div
          key={r}
          className={cn(
            "ribbon -mx-[6vw] py-3 md:py-5",
            r ? "relative z-0 -mt-6 bg-white text-ink md:-mt-10" : "relative z-10 bg-flame text-ink",
            "motion-reduce:mx-0 motion-reduce:mt-0 motion-reduce:px-5",
          )}
        >
          <div className="band flex w-max motion-reduce:w-auto motion-reduce:flex-wrap">
            {[0, 1].map((copy) => (
              <p key={copy} aria-hidden={copy === 1} className={cn("flex shrink-0 items-center motion-reduce:flex-wrap", copy === 1 && "motion-reduce:hidden")}>
                {row.map((q) => (
                  <Fragment key={q}>
                    <span className="display px-5 py-2 text-[8vw] whitespace-nowrap md:text-[4.6vw] motion-reduce:whitespace-normal">{q}</span>
                    <span aria-hidden className={cn("size-[1.8vw] shrink-0 rounded-full", r ? "bg-flame" : "bg-ink")} />
                  </Fragment>
                ))}
              </p>
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
