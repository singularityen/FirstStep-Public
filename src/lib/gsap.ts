import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText, ScrambleTextPlugin)

export const MOTION_OK = "(prefers-reduced-motion: no-preference)"
export const motionOk = () => window.matchMedia(MOTION_OK).matches

const POP = ["#4cc9ff", "#ff9248", "#ff4f7b", "#6d4aff", "#ffffff"]

// Letters near the pointer jump up, lean and warm in color. Returns the cleanup.
// Call inside a MOTION_OK matchMedia block.
export function proximity(host: HTMLElement, letters: Element[], radius = 220) {
  const base = letters.map((el) => getComputedStyle(el).color)
  const warm = base.map((c) => gsap.utils.interpolate([c, "#ff9248", "#4cc9ff"]))
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return
    letters.forEach((el, i) => {
      const r = el.getBoundingClientRect()
      const dx = e.clientX - (r.left + r.width / 2)
      const pull = Math.max(0, 1 - Math.hypot(dx, e.clientY - (r.top + r.height / 2)) / radius) ** 2
      gsap.to(el, { y: -r.height * 0.22 * pull, rotation: gsap.utils.clamp(-14, 14, -dx * 0.12) * pull, scale: 1 + 0.18 * pull, color: warm[i](pull), duration: 0.35, overwrite: "auto" })
    })
  }
  const rest = () => gsap.to(letters, { y: 0, rotation: 0, scale: 1, color: (i) => base[i], duration: 0.9, ease: "elastic.out(1, 0.45)", overwrite: "auto" })
  host.addEventListener("pointermove", move)
  host.addEventListener("pointerleave", rest)
  return () => {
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
