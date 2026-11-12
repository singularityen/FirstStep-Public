import { useRef } from "react"
import { gsap, SplitText, useGSAP, MOTION_OK } from "@/lib/gsap"
import { SectionSky } from "@/components/SectionSky"

// One sentence that lights up word by word as you scroll through it.
export function Statement() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(".say", { type: "words" })
        gsap.fromTo(
          split.words,
          { opacity: 0.12, yPercent: 25, rotation: 3 },
          { opacity: 1, yPercent: 0, rotation: 0, stagger: 0.4, ease: "none", scrollTrigger: { trigger: root.current, start: "top 75%", end: "bottom 65%", scrub: 0.5 } },
        )
        return () => split.revert()
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} className="relative isolate px-5 py-32 md:px-10 md:py-52">
      <SectionSky sky="aurora" />
      <p className="say display max-w-6xl text-[10vw] md:text-[6.4vw]">
        You don't need the whole plan. You need one small piece and ten minutes.
      </p>
    </section>
  )
}
