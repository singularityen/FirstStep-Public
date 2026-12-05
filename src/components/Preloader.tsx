import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

const STEPS = 5

// The site's whole idea in four seconds. The staircase sets itself up in hard notches, like the
// headings do. The yellow square stands at the foot of it, edges toward the first riser, backs
// off, edges in again: not ready. Then it goes. It climbs each riser in four notches and walks
// each tread, and every tread it crosses turns yellow behind it, the way a done day does in the
// tool. The first step is slow; each one after is quicker, because the last one is something to
// stand on. On the top step it settles. The page leaves as a staircase, one column at a time.
// Only runs when motion is allowed (App skips it otherwise).
export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const blocks = gsap.utils.toArray<HTMLElement>(".pre-block")
      const fills = gsap.utils.toArray<HTMLElement>(".pre-fill")
      const hop = document.querySelector<HTMLElement>(".pre-hop")!
      const half = hop.offsetWidth / 2
      // The square's centre, standing against the riser of block i.
      const foot = (i: number) => blocks[i].offsetLeft - half
      const tl = gsap.timeline({ onComplete: onDone })

      // Set up: the word rises, the stairs come up in notches, left to right.
      tl.from(".pre-word", { yPercent: 110, duration: 0.8, ease: "power3.out" })
        .from(blocks, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.5, stagger: 0.09, ease: "steps(4)" }, 0.15)
        .set(hop, { autoAlpha: 1, x: half * 1.5, y: 0 })
        .from(".pre-body", { scaleY: 0, duration: 0.25, ease: "steps(3)" })

      // Hesitation: two tries at the first riser, the second shorter and quicker to give up.
      const gap = foot(0) - half * 1.5
      tl.to(hop, { x: `+=${gap * 0.55}`, duration: 0.42, ease: "power2.out" }, "+=0.35")
        .to(hop, { x: `-=${gap * 0.4}`, duration: 0.3, ease: "power2.inOut" }, "+=0.28")
        .to(hop, { x: `+=${gap * 0.3}`, duration: 0.22, ease: "power2.out" }, "+=0.18")
        .to(".pre-body", { scaleY: 0.86, duration: 0.12, ease: "power2.in" }, "+=0.22") // a breath in
        .to(".pre-body", { scaleY: 1, duration: 0.1, ease: "power2.out" })

      // The climb. Each step takes about 0.72 of the one before.
      let pace = 0.62
      blocks.forEach((b, i) => {
        const top = -b.offsetHeight
        const next = i + 1 < blocks.length ? foot(i + 1) : b.offsetLeft + b.offsetWidth / 2
        tl.to(hop, { x: foot(i), duration: pace * 0.35, ease: "power1.inOut" })
          // Up the riser in four notches.
          .to(hop, { y: top, duration: pace * 0.4, ease: "steps(4)" })
          // Across the tread; the tread goes yellow under it as it walks.
          .addLabel(`tread${i}`)
          .to(hop, { x: next, duration: pace * 0.6, ease: i + 1 < blocks.length ? "power1.inOut" : "power2.out" }, `tread${i}`)
          .to(fills[i], { scaleX: Math.min(1, (next + half - b.offsetLeft) / b.offsetWidth), duration: pace * 0.6, ease: i + 1 < blocks.length ? "power1.inOut" : "power2.out" }, `tread${i}`)
        pace *= 0.72
      })

      // Top step: it settles once, the last tread finishes filling, a beat to look at it.
      // It turns graphite as it lands, so it still reads against a staircase that is all yellow now.
      tl.to(".pre-body", { scaleY: 0.8, scaleX: 1.12, duration: 0.08, ease: "power2.in" })
        .set(".pre-body", { backgroundColor: "#1d1d20" })
        .to(".pre-body", { scaleY: 1, scaleX: 1, duration: 0.3, ease: "power3.out" })
        .to(fills[fills.length - 1], { scaleX: 1, duration: 0.3, ease: "power2.out" }, "<")

      // Leave as a staircase: the content lifts away, then the paper goes up in columns.
      tl.to(".pre-content", { yPercent: -12, autoAlpha: 0, duration: 0.4, ease: "power2.in" }, "+=0.45")
        .to(".pre-col", { yPercent: -100, duration: 0.7, stagger: 0.07, ease: "power4.inOut" }, "-=0.15")
    },
    { scope: root },
  )
  return (
    <div ref={root} aria-hidden className="fixed inset-0 z-[90]">
      <div className="absolute inset-0 flex">
        {Array.from({ length: STEPS }, (_, i) => (
          // A hair of overlap so no seam shows between columns while they stand still.
          <div key={i} className="pre-col -mr-px flex-1 bg-paper" />
        ))}
      </div>
      <div className="pre-content relative flex h-full flex-col justify-end px-5 pb-10 md:px-10">
        <p className="mb-8 overflow-hidden">
          <span className="pre-word display block text-[12vw] text-graphite md:text-[7vw]">First Step</span>
        </p>
        {/* The left padding is floor: where the square stands before it starts. */}
        <div className="relative flex items-end gap-1 pl-[9vw] md:pl-[7vw]">
          {Array.from({ length: STEPS }, (_, i) => (
            <div key={i} className="pre-block relative flex-1 overflow-hidden bg-graphite" style={{ height: `${(i + 1) * 3.2}vw` }}>
              <span className="pre-fill absolute inset-0 origin-left scale-x-0 bg-pencil" />
            </div>
          ))}
          {/* The outer span travels; the inner one squashes from its feet. */}
          <span className="pre-hop invisible absolute bottom-0 left-0 -ml-[1.4vw] size-[2.8vw] min-h-3 min-w-3">
            <span className="pre-body block size-full origin-bottom bg-pencil" />
          </span>
        </div>
      </div>
    </div>
  )
}
