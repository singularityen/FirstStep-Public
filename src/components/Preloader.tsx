import { useRef } from "react"
import { gsap, useGSAP } from "@/lib/gsap"

// A curtain of five flame slats. The count runs to 100, the words leave, then the
// slats lift one after another and the page underneath can start.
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
        .from(".pre-word", { yPercent: 110, rotation: 5, duration: 0.7, stagger: 0.08, ease: "power4.out" }, 0)
        .to(".pre-word", { yPercent: -110, duration: 0.45, stagger: 0.05, ease: "power3.in" }, ">-0.05")
        .to(".pre-top", { autoAlpha: 0, duration: 0.2 }, "<")
        .to(".pre-slat", { yPercent: -101, duration: 0.8, ease: "power4.inOut", stagger: { each: 0.07, from: "center" } }, ">-0.25")
    },
    { scope: root },
  )

  return (
    <div ref={root} className="fixed inset-0 z-[90] flex flex-col justify-between p-6 text-ink md:p-10">
      <div aria-hidden className="absolute inset-0 -z-10 flex">
        {[0, 1, 2, 3, 4].map((i) => (
          // Slightly wider than a fifth, so no seams show between slats.
          <div key={i} className="pre-slat -mr-px h-full flex-1 bg-flame" />
        ))}
      </div>
      <div className="pre-top flex justify-between text-sm font-semibold tracking-widest uppercase">
        <span>First Step</span>
        <span ref={num} className="tabular-nums">000</span>
      </div>
      <p className="display text-[18vw] md:text-[13vw]" aria-label="Start small">
        <span className="block overflow-hidden"><span className="pre-word block">Start</span></span>
        <span className="block overflow-hidden"><span className="pre-word block">small.</span></span>
      </p>
      <div />
    </div>
  )
}
