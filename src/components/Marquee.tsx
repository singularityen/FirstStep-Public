import { Fragment, useRef } from "react"
import { gsap, ScrollTrigger, useGSAP, MOTION_OK } from "@/lib/gsap"

const WORDS = ["Ten minutes", "One piece", "Then the next", "Start today"]

// The step, at text size: a riser and a tread.
const Glyph = () => (
  <svg viewBox="0 0 20 20" aria-hidden className="mx-[0.35em] inline size-[0.55em] fill-current align-middle">
    <path d="M0 20V10h10V0h10v20z" />
  </svg>
)

// A yellow band with a stepped top edge. It runs on its own, speeds up with the scroll,
// and turns around when the scroll does.
export function Marquee() {
  const root = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const loop = gsap.to(".band", { xPercent: -50, duration: 26, ease: "none", repeat: -1 })
        let dir = 1
        ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            dir = self.direction
            gsap.to(loop, { timeScale: dir * (1 + Math.min(Math.abs(self.getVelocity()) / 260, 7)), duration: 0.25, overwrite: true })
            gsap.to(loop, { timeScale: dir, duration: 1, delay: 0.25 })
          },
        })
        // The stairs along the top edge climb in from the left as the band arrives.
        gsap.from(".band-edge", { scaleY: 0, transformOrigin: "50% 100%", stagger: 0.06, ease: "steps(5)", scrollTrigger: { trigger: root.current, start: "top 95%", end: "top 55%", scrub: 0.4 } })
      })
    },
    { scope: root },
  )
  const run = (
    <span className="flex shrink-0 items-center pr-[0.35em]">
      {WORDS.map((w) => (
        <Fragment key={w}>
          {w}
          <Glyph />
        </Fragment>
      ))}
    </span>
  )
  return (
    <section ref={root} aria-label="Ten minutes, one piece, then the next, start today" data-tone="light" className="relative overflow-clip bg-graphite">
      <div aria-hidden className="flex h-10 items-end md:h-16">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="band-edge flex-1 bg-pencil" style={{ height: `${((i + 1) / 8) * 100}%` }} />
        ))}
      </div>
      <div aria-hidden className="overflow-hidden bg-pencil py-6 text-graphite md:py-10">
        <div className="band display flex w-max text-[13vw] whitespace-nowrap md:text-[7.5vw] motion-reduce:flex-wrap">
          {run}
          {run}
        </div>
      </div>
    </section>
  )
}
