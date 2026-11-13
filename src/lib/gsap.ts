import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, ScrambleTextPlugin)

export const MOTION_OK = "(prefers-reduced-motion: no-preference)"
export const motionOk = () => window.matchMedia(MOTION_OK).matches

const POP = ["#ff4a1c", "#2340ff", "#ffffff", "#8fa2ff", "#ff4a1c"]

// The pointer shoves nearby letters out of its way; they spring back when it leaves.
// Returns the cleanup. Call inside a MOTION_OK matchMedia block.
export function proximity(host: HTMLElement, letters: Element[], radius = 240) {
  // Resting centers, measured once per pass through the host so a moved letter is not chasing itself.
  let homes: { x: number; y: number }[] = []
  const measure = () => {
    homes = letters.map((el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2 - Number(gsap.getProperty(el, "x")), y: r.top + r.height / 2 - Number(gsap.getProperty(el, "y")) }
    })
  }
  let at = NaN
  let last: PointerEvent | undefined
  let frame = 0
  // Letters currently pushed; letters outside the radius that are already home get no new tween.
  const pushed = new Set<number>()
  const apply = () => {
    frame = 0
    const e = last!
    if (window.scrollY !== at) (measure(), (at = window.scrollY))
    letters.forEach((el, i) => {
      const dx = homes[i].x - e.clientX
      const dy = homes[i].y - e.clientY
      const far = Math.hypot(dx, dy) || 1
      const pull = Math.max(0, 1 - far / radius) ** 2
      if (!pull && !pushed.has(i)) return
      if (pull) pushed.add(i)
      else pushed.delete(i)
      const push = radius * 0.34 * pull
      gsap.to(el, { x: (dx / far) * push, y: (dy / far) * push, rotation: gsap.utils.clamp(-22, 22, dx * 0.16) * pull, scale: 1 + 0.12 * pull, duration: 0.4, ease: "power3.out", overwrite: "auto" })
    })
  }
  // One pass per frame, however often the pointer reports.
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    last = e
    frame ||= requestAnimationFrame(apply)
  }
  const rest = () => {
    cancelAnimationFrame(frame)
    frame = 0
    pushed.clear()
    gsap.to(letters, { x: 0, y: 0, rotation: 0, scale: 1, duration: 1.1, ease: "elastic.out(1, 0.4)", overwrite: "auto" })
  }
  host.addEventListener("pointermove", move)
  host.addEventListener("pointerleave", rest)
  return () => {
    cancelAnimationFrame(frame)
    host.removeEventListener("pointermove", move)
    host.removeEventListener("pointerleave", rest)
  }
}

// A small burst of paper from the middle of `host`. Cleans up after itself.
export function burst(host: HTMLElement, count = 44) {
  if (!motionOk()) return
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span")
    bit.className = "pointer-events-none absolute top-1/2 left-1/2 z-50 block"
    bit.style.cssText = `width:${gsap.utils.random(6, 14)}px;height:${gsap.utils.random(6, 14)}px;background:${gsap.utils.random(POP)};border-radius:${gsap.utils.random([0, 0, 999])}px`
    host.append(bit)
    const angle = gsap.utils.random(0, Math.PI * 2)
    const reach = gsap.utils.random(140, 460)
    gsap
      .timeline({ onComplete: () => bit.remove() })
      .to(bit, {
        x: Math.cos(angle) * reach,
        y: Math.sin(angle) * reach - 120,
        rotation: gsap.utils.random(-540, 540),
        duration: gsap.utils.random(0.7, 1.2),
        ease: "power3.out",
      })
      .to(bit, { y: "+=220", autoAlpha: 0, duration: 0.7, ease: "power2.in" }, "-=0.25")
  }
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
