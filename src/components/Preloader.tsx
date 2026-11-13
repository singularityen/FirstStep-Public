import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

const STEPS = 5

// A staircase builds itself, a yellow square climbs it one step at a time, then the
// curtain lifts. Only runs when motion is allowed (App skips it otherwise).
export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const blocks = gsap.utils.toArray<HTMLElement>(".pre-block")
      const tl = gsap.timeline({ onComplete: onDone, defaults: { ease: "power3.out" } })
      tl.from(blocks, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.45, stagger: 0.07 })
        .from(".pre-word", { yPercent: 110, duration: 0.5 }, "<0.15")
        .set(".pre-hop", { autoAlpha: 1 })
      // One hop per step: up over the riser, across the tread.
      blocks.forEach((b) => {
        tl.to(".pre-hop", { x: b.offsetLeft + b.offsetWidth / 2, y: -b.offsetHeight, duration: 0.14, ease: "power2.out" })
      })
      tl.to(".pre-hop", { scale: 1.6, duration: 0.12, yoyo: true, repeat: 1 })
        .to(root.current, { yPercent: -100, duration: 0.7, ease: "power4.inOut" }, "+=0.05")
    },
    { scope: root },
  )
  return (
    <div ref={root} aria-hidden className="fixed inset-0 z-[90] flex flex-col justify-end bg-paper px-5 pb-10 md:px-10">
      <p className="mb-8 overflow-hidden">
        <span className="pre-word display block text-[12vw] text-graphite md:text-[7vw]">First Step</span>
      </p>
      <div className="relative flex items-end gap-1">
        {Array.from({ length: STEPS }, (_, i) => (
          <div key={i} className="pre-block flex-1 bg-graphite" style={{ height: `${(i + 1) * 3.2}vw` }} />
        ))}
        <span className="pre-hop invisible absolute bottom-0 left-0 -ml-[1.4vw] size-[2.8vw] min-h-3 min-w-3 bg-pencil" />
      </div>
    </div>
  )
}
