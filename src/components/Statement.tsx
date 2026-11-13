import { useRef } from "react"
import { World } from "@/components/World"
import { gsap, SplitText, useGSAP, MOTION_OK } from "@/lib/gsap"

// One sentence on graph paper. The words start hollow and scrolling inks them in,
// one after another; the last two get a highlighter swipe.
export function Statement() {
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(".say", { type: "words" })
        const tl = gsap.timeline({ scrollTrigger: { trigger: root.current, start: "top 65%", end: "bottom 80%", scrub: 0.5 } })
        tl.fromTo(split.words, { color: "rgba(10,10,15,0)", yPercent: 18 }, { color: "rgba(10,10,15,1)", yPercent: 0, stagger: 0.4, ease: "none" })
          // The highlighter runs across "ten minutes." once those words are inked.
          .fromTo(
            split.words.slice(-2),
            { backgroundImage: "linear-gradient(#ff4a1c, #ff4a1c)", backgroundRepeat: "no-repeat", backgroundPosition: "0 60%", backgroundSize: "0% 70%" },
            { backgroundSize: "100% 70%", stagger: 0.5, duration: 0.8, ease: "none" },
            ">-0.4",
          )
        return () => split.revert()
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="say" data-tone="light" className="sheet px-5 py-36 text-ink md:px-10 md:py-56">
      <World kind="paper" />
      <p className="say vel display max-w-6xl text-[10vw] md:text-[6.4vw]">You don't need the whole plan. You need one small piece and ten minutes.</p>
    </section>
  )
}
