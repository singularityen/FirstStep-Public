import { useRef } from "react"
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap"

const TARGETS = "[data-cursor], a, button, label, [role='radio'], input, textarea"

// The pointer: a dot that swells over things you can press and shows their
// `data-cursor` word, a soft light that follows it, and a ring on each press.
// The trail itself is the shader CursorTrail in each SectionSky. Mouse only, and off
// when reduced motion is on.
export function Cursor() {
  const root = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const glow = useRef<HTMLDivElement>(null)

  useGSAP(() => {
    const mm = gsap.matchMedia()
    mm.add(`${MOTION_OK} and (pointer: fine)`, () => {
      const el = root.current!
      document.documentElement.classList.add("custom-cursor")
      const xTo = gsap.quickTo(el, "x", { duration: 0.3, ease: "power3" })
      const yTo = gsap.quickTo(el, "y", { duration: 0.3, ease: "power3" })
      const gx = gsap.quickTo(glow.current, "x", { duration: 1.1, ease: "power3" })
      const gy = gsap.quickTo(glow.current, "y", { duration: 1.1, ease: "power3" })
      const size = gsap.quickTo(dot.current, "scale", { duration: 0.35, ease: "power3" })

      const move = (e: PointerEvent) => {
        xTo(e.clientX)
        yTo(e.clientY)
        gx(e.clientX)
        gy(e.clientY)
        el.style.visibility = glow.current!.style.visibility = "visible"
      }
      const over = (e: PointerEvent) => {
        const hit = (e.target as Element).closest?.(TARGETS)
        const word = hit?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? ""
        label.current!.textContent = word
        size(word ? 5.5 : hit ? (hit.matches("input, textarea") ? 0.4 : 2.4) : 1)
      }
      // A press sends out a ring.
      const down = (e: PointerEvent) => {
        gsap.fromTo(el, { scale: 0.75 }, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)" })
        const ring = document.createElement("span")
        ring.className = "pointer-events-none fixed z-[99] size-24 -translate-1/2 rounded-full border-2 border-sky"
        ring.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`
        document.body.append(ring)
        gsap.fromTo(ring, { scale: 0.1, opacity: 1 }, { scale: 1.6, opacity: 0, duration: 0.7, ease: "power3.out", onComplete: () => ring.remove() })
      }
      const leave = () => (el.style.visibility = glow.current!.style.visibility = "hidden")

      window.addEventListener("pointermove", move)
      window.addEventListener("pointerover", over)
      window.addEventListener("pointerdown", down)
      document.documentElement.addEventListener("pointerleave", leave)
      return () => {
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerover", over)
        window.removeEventListener("pointerdown", down)
        document.documentElement.removeEventListener("pointerleave", leave)
        document.documentElement.classList.remove("custom-cursor")
        leave()
      }
    })
  })

  return (
    <div aria-hidden>
      {/* Light that the pointer carries around: it brightens whatever sky is behind it. */}
      <div ref={glow} className="pointer-events-none invisible fixed top-0 left-0 -z-[5] size-0">
        <div className="absolute size-[42rem] -translate-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_146_72/0.35),rgb(255_79_123/0.12)_55%,transparent)]" />
      </div>
      <div ref={root} className="pointer-events-none invisible fixed top-0 left-0 z-[100] mix-blend-difference">
        <div ref={dot} className="absolute -top-2 -left-2 size-4 rounded-full bg-white" />
        <span
          ref={label}
          className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 text-[11px] font-bold tracking-widest whitespace-nowrap text-black uppercase"
        />
      </div>
    </div>
  )
}
