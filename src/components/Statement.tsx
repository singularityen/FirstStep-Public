import { useRef } from "react"
import { World } from "@/components/World"
import { gsap, SplitText, useGSAP, MOTION_OK } from "@/lib/gsap"

// A small picture set into the line where a word would sit, cut with the step.
function Frame({ src, alt }: { src: string; alt: string }) {
  return (
    <span className="say-frame step-tip mx-[0.12em] inline-block h-[0.78em] w-[1.35em] overflow-hidden align-[-0.06em] [--s:0.2em]">
      <img src={src} alt={alt} width={420} height={300} loading="lazy" decoding="async" className="pic size-full" />
    </span>
  )
}

// The idea in one line. As it scrolls in, each picture opens up inside the sentence and
// the words come up to full white one after another.
export function Statement() {
  const root = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(".say-line", { type: "words" })
        const tl = gsap.timeline({ scrollTrigger: { trigger: ".say-line", start: "top 80%", end: "bottom 45%", scrub: 0.5 } })
        tl.from(split.words, { opacity: 0.15, y: "0.18em", stagger: 0.12, ease: "steps(4)" }).from(".say-frame", { width: 0, marginInline: 0, stagger: 0.25, ease: "power2.out" }, 0)
        gsap.from(".say-copy > *", { y: 28, autoAlpha: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".say-copy", start: "top 85%", once: true } })
        return () => split.revert()
      })
    },
    { scope: root },
  )
  return (
    <section ref={root} id="say" data-tone="dark" className="relative isolate overflow-clip px-5 py-32 text-paper md:px-10 md:py-48">
      <World kind="dots" />
      <h2 className="say-line display max-w-[16ch] text-[clamp(2.75rem,0.8rem+6.6vw,8.25rem)]">
        One piece, <Frame src="/pics/minimal-pencils-on-yellow-unsplash.jpg" alt="Two grey pencils on yellow paper" /> ten minutes,{" "}
        <Frame src="/pics/stopwatch-made-in-ussr.jpg" alt="A mechanical stopwatch" /> today. <Frame src="/pics/manual-scrollable-wooden-wall-calendar.jpg" alt="A wooden wall calendar showing Saturday the 13th" />
      </h2>
      <div className="say-copy mt-16 grid gap-8 md:mt-24 md:grid-cols-12">
        <p className="text-xl leading-snug md:col-span-5 md:col-start-1 md:text-2xl">
          You don't need the whole plan before you begin. You need the smallest piece you can name, ten minutes on a clock, and the decision to do it today.
        </p>
        <p className="text-lg leading-relaxed text-steel md:col-span-4 md:col-start-8">
          Most of the dread around a big project is the blank page. Once one piece exists, the next one has something to stand on. That is the whole method, and it is yours to run.
        </p>
      </div>
    </section>
  )
}
