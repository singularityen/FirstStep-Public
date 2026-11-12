import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

// Counts to 100, then the curtain lifts and tells the page it can start.
// App only mounts this when motion is allowed.
export function Preloader({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const num = useRef<HTMLSpanElement>(null)

  useGSAP(
    () => {
      const count = { n: 0 }
      gsap
        .timeline({ onComplete: onDone })
        .to(count, {
          n: 100,
          duration: 1.1,
          ease: "power2.inOut",
          onUpdate: () => (num.current!.textContent = String(Math.round(count.n)).padStart(3, "0")),
        })
        .from(".pre-word", { yPercent: 110, duration: 0.7, stagger: 0.08, ease: "power4.out" }, 0)
        .to(".pre-bar", { scaleX: 1, duration: 1.1, ease: "power2.inOut" }, 0)
        .to(".pre-word", { yPercent: -110, duration: 0.45, stagger: 0.05, ease: "power3.in" }, ">-0.05")
        .to(root.current, { yPercent: -100, duration: 0.8, ease: "power4.inOut" }, ">-0.2")
    },
    { scope: root },
  )

  return (
    <div ref={root} className="fixed inset-0 z-[90] flex flex-col justify-between bg-sky p-6 text-ink md:p-10">
      <div className="flex justify-between text-sm font-semibold tracking-widest uppercase">
        <span>First Step</span>
        <span ref={num} className="tabular-nums">000</span>
      </div>
      <p className="display text-[18vw] md:text-[13vw]" aria-label="Start small">
        <span className="block overflow-hidden"><span className="pre-word block">Start</span></span>
        <span className="block overflow-hidden"><span className="pre-word block">small.</span></span>
      </p>
      <div className="pre-bar h-1.5 origin-left scale-x-0 bg-ink" />
    </div>
  )
}
