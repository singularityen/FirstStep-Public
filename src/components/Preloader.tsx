import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

const STEPS = 5
const DUST = ["#1d1d20", "#55555c", "#c9c9cd", "#ffc61a"]

// A staircase builds itself, then a yellow square climbs it: it crouches, springs over each
// riser with a stretch, lands with a squash and a puff of square dust, and on the top step
// takes one big jump and plops down with a stamp and a burst of paper. Then the curtain lifts.
// Only runs when motion is allowed (App skips it otherwise).
export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const stairs = useRef<HTMLDivElement>(null)
  useGSAP(
    () => {
      const host = stairs.current!
      const blocks = gsap.utils.toArray<HTMLElement>(".pre-block")
      const unit = blocks[0].offsetWidth / 12 // particle size follows the stair size

      // Square bits thrown out from (x, y) in stair coordinates, y measured up from the floor.
      const puff = (x: number, y: number, count: number, reach: number, lift: number) => {
        for (let i = 0; i < count; i++) {
          const bit = document.createElement("span")
          const side = gsap.utils.random(0.6, 1.4) * unit
          bit.style.cssText = `position:absolute;left:${x}px;bottom:${y}px;width:${side}px;height:${side}px;background:${gsap.utils.random(DUST)};pointer-events:none`
          host.append(bit)
          const dir = i % 2 ? 1 : -1
          gsap
            .timeline({ onComplete: () => bit.remove() })
            .to(bit, { x: dir * gsap.utils.random(0.3, 1) * reach, y: -gsap.utils.random(0.2, 1) * lift, rotation: dir * gsap.utils.random(90, 270), duration: gsap.utils.random(0.45, 0.7), ease: "power2.out" })
            .to(bit, { y: `+=${lift * 0.6}`, autoAlpha: 0, duration: 0.35, ease: "power1.in" }, "-=0.2")
        }
      }
      // An outlined square that opens out and fades where the square lands hard.
      const stamp = (x: number, y: number) => {
        const ring = document.createElement("span")
        const side = unit * 8
        ring.style.cssText = `position:absolute;left:${x - side / 2}px;bottom:${y - side / 4}px;width:${side}px;height:${side}px;border:${Math.max(2, unit * 0.5)}px solid #1d1d20;pointer-events:none`
        host.append(ring)
        gsap.fromTo(ring, { scale: 0.2, autoAlpha: 0.9 }, { scale: 1.8, rotation: 45, autoAlpha: 0, duration: 0.7, ease: "power3.out", onComplete: () => ring.remove() })
      }

      const tl = gsap.timeline({ onComplete: onDone, defaults: { ease: "power3.out" } })
      tl.from(blocks, { scaleY: 0, transformOrigin: "50% 100%", duration: 0.5, stagger: 0.08, ease: "back.out(1.6)" })
        .from(".pre-word", { yPercent: 110, duration: 0.7 }, "<0.2")
        // The square pops up already standing on the first step, then hops the rest.
        .set(".pre-hop", { autoAlpha: 1, x: blocks[0].offsetLeft + blocks[0].offsetWidth / 2, y: -blocks[0].offsetHeight })
        .from(".pre-body", { scaleY: 0, duration: 0.3, ease: "back.out(3)" })

      // One hop per remaining step: crouch, spring over the riser in an arc (stretched in
      // the air), land with a squash and a puff of dust, wobble back to square.
      const GAP = 0.52 // seconds between hops
      const CROUCH = 0.08
      const AIR = 0.3
      const hops = blocks.slice(1)
      hops.forEach((b, i) => {
        const x = b.offsetLeft + b.offsetWidth / 2
        const top = -b.offsetHeight
        const t = `hops+=${i * GAP}`
        const up = `hops+=${i * GAP + CROUCH}`
        const land = `hops+=${i * GAP + CROUCH + AIR}`
        if (i === 0) tl.addLabel("hops")
        // overwrite: the crouch cuts short the previous landing's wobble.
        tl.to(".pre-body", { scaleX: 1.3, scaleY: 0.7, duration: CROUCH, ease: "power2.in", overwrite: "auto" }, t)
          .to(".pre-hop", { x, duration: AIR, ease: "power1.inOut" }, up)
          .to(".pre-hop", { y: top - b.offsetWidth * 0.45, duration: AIR / 2, ease: "power2.out" }, up)
          .to(".pre-hop", { y: top, duration: AIR / 2, ease: "power2.in" }, `hops+=${i * GAP + CROUCH + AIR / 2}`)
          .to(".pre-body", { scaleX: 0.82, scaleY: 1.22, duration: AIR / 2, ease: "power1.out" }, up)
          .to(".pre-body", { scaleX: 1, scaleY: 1, duration: AIR / 2 }, `hops+=${i * GAP + CROUCH + AIR / 2}`)
          .to(".pre-body", { scaleX: 1.35, scaleY: 0.65, duration: 0.06, ease: "power2.out" }, land)
          .to(".pre-body", { scaleX: 1, scaleY: 1, duration: 0.4, ease: "elastic.out(1, 0.4)" }, `hops+=${i * GAP + CROUCH + AIR + 0.06}`)
          .call(() => puff(x, b.offsetHeight, 6, b.offsetWidth * 0.5, b.offsetWidth * 0.25), [], land)
      })

      // The top: a big jump straight up with a full 360 spin, a hard plop, a stamp and a burst of paper.
      const last = blocks[blocks.length - 1]
      const lx = last.offsetLeft + last.offsetWidth / 2
      const ltop = -last.offsetHeight
      tl.addLabel("plop", `hops+=${hops.length * GAP + 0.15}`)
        .to(".pre-body", { scaleX: 1.45, scaleY: 0.55, rotation: 0, duration: 0.18, ease: "power2.in", overwrite: "auto" }, "plop")
        .to(".pre-hop", { y: ltop - last.offsetWidth * 1.5, duration: 0.34, ease: "power3.out" }, "plop+=0.18")
        .to(".pre-body", { scaleX: 0.75, scaleY: 1.35, rotation: 360, duration: 0.34, ease: "power2.out" }, "plop+=0.18")
        .to(".pre-hop", { y: ltop, duration: 0.22, ease: "power3.in" }, "plop+=0.52")
        .to(".pre-body", { scaleX: 1, scaleY: 1, rotation: 360, duration: 0.18 }, "plop+=0.52")
        .to(".pre-body", { scaleX: 1.6, scaleY: 0.45, rotation: 360, duration: 0.07, ease: "power2.out" }, "plop+=0.74")
        .call(() => (stamp(lx, last.offsetHeight), puff(lx, last.offsetHeight, 22, last.offsetWidth * 1.6, last.offsetWidth * 1.1)), [], "plop+=0.74")
        .to(".pre-body", { scaleX: 1, scaleY: 1, rotation: 360, duration: 0.6, ease: "elastic.out(1.2, 0.3)" }, "plop+=0.81")
        .to(root.current, { yPercent: -100, duration: 0.9, ease: "power4.inOut" }, "plop+=1.3")
    },
    { scope: root },
  )
  return (
    <div ref={root} aria-hidden className="fixed inset-0 z-[90] flex flex-col justify-end bg-paper px-5 pb-10 md:px-10">
      <p className="mb-8 overflow-hidden">
        <span className="pre-word display block text-[12vw] text-graphite md:text-[7vw]">First Step</span>
      </p>
      <div ref={stairs} className="relative flex items-end gap-1">
        {Array.from({ length: STEPS }, (_, i) => (
          <div key={i} className="pre-block flex-1 bg-graphite" style={{ height: `${(i + 1) * 3.2}vw` }} />
        ))}
        {/* The outer span travels; the inner one squashes and stretches from its feet. */}
        <span className="pre-hop invisible absolute bottom-0 left-0 -ml-[1.4vw] size-[2.8vw] min-h-3 min-w-3">
          <span className="pre-body block size-full origin-bottom bg-pencil" />
        </span>
      </div>
    </div>
  )
}
