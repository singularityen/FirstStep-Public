import { useEffect, useRef } from "react"
import { ArrowDown, ArrowRight } from "lucide-react"
import { motion } from "motion/react"
import { Avatar } from "@originkit/avatars/react"
import { Button } from "@/components/ui/button"
import { Magnetic } from "@/components/spring"
import { World } from "@/components/World"
import { QUESTIONS } from "@/lib/state"
import { gsap, SplitText, useGSAP, MOTION_OK, proximity } from "@/lib/gsap"

// `ready` flips when the preloader has lifted; the intro waits for it.
export function Hero({ ready, started }: { ready: boolean; started: boolean }) {
  const root = useRef<HTMLElement>(null)
  const intro = useRef<gsap.core.Timeline>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(".hero-in", { type: "chars" })
        let off = () => {}
        intro.current = gsap
          .timeline({ paused: true, defaults: { ease: "power4.out" } })
          .from(split.chars, { yPercent: 120, rotation: 8, duration: 0.9, stagger: 0.022 })
          // The highlighter swipe behind the middle line.
          .from(".hero-mark", { scaleX: 0, duration: 0.7, ease: "power3.inOut" }, 0.35)
          .from(".hero-fade", { autoAlpha: 0, y: 24, duration: 0.8, stagger: 0.1 }, "-=0.7")
          .from(".hero-buddy", { scale: 0, rotation: -30, duration: 0.9, ease: "back.out(2)" }, "-=0.8")
          // Once the letters have landed they stop being masked and start dodging the pointer.
          .add(() => {
            gsap.set(".hero-line", { overflow: "visible" })
            off = proximity(root.current!.querySelector("h1")!, split.chars)
          })

        // Leaving: the lines swing apart like doors and the whole block sinks back
        // while the next sheet slides over it.
        const out = { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.6 }
        gsap.utils.toArray<HTMLElement>(".hero-line").forEach((line, i) =>
          gsap.to(line, { xPercent: i % 2 ? 22 : -22, rotation: i % 2 ? 5 : -5, ease: "none", scrollTrigger: out }),
        )
        gsap.to(".hero-inner", { scale: 0.86, yPercent: 14, autoAlpha: 0.25, ease: "none", scrollTrigger: out })

        // The buddy keeps asking.
        const asks = gsap.timeline({ repeat: -1, delay: 3 })
        QUESTIONS.forEach((q) =>
          asks.to(".hero-ask", { duration: 1, scrambleText: { text: q, chars: "lowerCase", speed: 0.5 } }, "+=2.6"),
        )
        return () => (off(), split.revert())
      })
    },
    { scope: root },
  )

  useEffect(() => {
    if (ready) intro.current?.play()
  }, [ready])

  return (
    <section ref={root} id="top" data-tone="dark" className="relative isolate flex min-h-svh flex-col overflow-hidden px-5 pt-28 pb-20 md:px-10">
      <World kind="hero" />
      <div className="hero-inner flex flex-1 origin-bottom flex-col justify-end">
        <div className="hero-buddy absolute top-24 right-5 z-10 md:top-28 md:right-10">
          {/* Grab the buddy and fling it: it springs back to its corner. */}
          <motion.div
            drag
            dragSnapToOrigin
            dragElastic={0.6}
            whileDrag={{ scale: 1.12, rotate: -8 }}
            whileHover={{ rotate: 4 }}
            className="flex touch-none flex-col items-end gap-3"
            data-cursor="Drag"
          >
            <p aria-hidden className="hero-ask max-w-56 rounded-2xl rounded-br-none bg-white px-4 py-3 text-sm font-semibold text-ink md:max-w-64 md:text-base">
              What do you need to turn in?
            </p>
            <Avatar style="buddies" name="First Step" size={112} label="First Step buddy" />
          </motion.div>
        </div>

        <p className="hero-fade mb-8 max-w-md text-lg font-medium text-pretty md:text-xl">
          Big project, far deadline, no idea where to begin? You break it down. First Step only asks the questions and runs the clock.
        </p>
        <h1 className="display text-[min(12.5vw,20svh)]">
          <span className="hero-line block overflow-hidden py-[0.05em]"><span className="hero-in block">Start</span></span>
          <span className="hero-line relative isolate block w-fit overflow-hidden py-[0.05em]">
            <span aria-hidden className="hero-mark absolute inset-x-[-0.07em] top-[0.09em] bottom-[0.05em] -z-10 origin-left -rotate-1 bg-flame" />
            <span className="hero-in block">before you</span>
          </span>
          <span className="hero-line block overflow-hidden py-[0.05em]"><span className="hero-in block">feel ready.</span></span>
        </h1>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Magnetic className="hero-fade">
            <Button asChild className="h-14 rounded-full px-8 text-base font-bold" data-cursor="Go">
              <a href="#bench">{started ? "Back to your project" : "Start a project"} <ArrowRight /></a>
            </Button>
          </Magnetic>
          <Magnetic className="hero-fade" strength={0.2}>
            <Button asChild variant="outline" className="h-14 rounded-full border-2 border-white/70 bg-transparent px-8 text-base font-semibold text-white hover:bg-white hover:text-ink">
              <a href="#how">How it works <ArrowDown /></a>
            </Button>
          </Magnetic>
        </div>
      </div>
    </section>
  )
}
