import { gsap } from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

export const MOTION_OK = "(prefers-reduced-motion: no-preference)"
export const motionOk = () => window.matchMedia(MOTION_OK).matches

const POP = ["#ffc61a", "#1d1d20", "#ffc61a", "#c9c9cd", "#ffffff"]

// A small burst of square paper from the middle of `host`. Cleans up after itself.
export function burst(host: HTMLElement, count = 44) {
  if (!motionOk()) return
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("span")
    bit.className = "pointer-events-none absolute top-1/2 left-1/2 z-50 block"
    const side = gsap.utils.random(6, 16, 1)
    bit.style.cssText = `width:${side}px;height:${side}px;background:${gsap.utils.random(POP)}`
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

