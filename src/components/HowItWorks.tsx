import { useRef } from "react"
import { Tilt } from "@/components/spring"
import { SectionSky } from "@/components/SectionSky"
import { cn } from "@/lib/utils"
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap"

// The four cards climb the sunrise: dusk, rose, ember, sun.
const PANELS = [
  { title: "Name it", body: "Type the project and the day it's due. That is the whole setup.", color: "bg-dusk text-foreground" },
  { title: "Break it down", body: "The app asks. You answer. Every piece on the list is one you wrote.", color: "bg-hot text-ink" },
  { title: "Pick one", body: "Not the whole project. One piece, small enough to start right now.", color: "bg-ember text-ink" },
  { title: "Run the clock", body: "5, 10 or 15 minutes. Come back done and pick the next one.", color: "bg-sky text-ink" },
]

// On wide screens the section pins and the cards travel sideways as you scroll.
// On phones, or with reduced motion, it is a plain stack.
export function HowItWorks() {
  const wrap = useRef<HTMLElement>(null)
  const track = useRef<HTMLDivElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(`${MOTION_OK} and (min-width: 768px)`, () => {
        const dist = () => track.current!.scrollWidth - window.innerWidth
        const slide = gsap.to(track.current, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: { trigger: wrap.current, pin: true, scrub: 0.6, end: () => `+=${dist()}`, invalidateOnRefresh: true },
        })
        // Numbers drift against the cards for depth.
        gsap.utils.toArray<HTMLElement>(".how-num").forEach((num) =>
          gsap.fromTo(
            num,
            { xPercent: 40 },
            { xPercent: -40, ease: "none", scrollTrigger: { trigger: num, containerAnimation: slide, start: "left right", end: "right left", scrub: true } },
          ),
        )
        // Each card swings upright as it comes in from the right.
        gsap.utils.toArray<HTMLElement>(".how-card").slice(1).forEach((card) =>
          gsap.from(card, { rotation: 7, yPercent: 10, ease: "none", scrollTrigger: { trigger: card, containerAnimation: slide, start: "left right", end: "left 55%", scrub: true } }),
        )
      })
    },
    { scope: wrap },
  )

  return (
    <section ref={wrap} id="how" className="relative isolate flex flex-col justify-center gap-8 overflow-hidden py-20 md:h-svh md:py-0 motion-reduce:h-auto motion-reduce:py-20">
      <SectionSky sky="swirl" />
      <h2 className="rise display px-5 text-[11vw] md:px-10 md:text-[5vw]">Four moves. All yours.</h2>
      <div ref={track} className="flex flex-col gap-5 px-5 md:w-max md:flex-row md:px-10 motion-reduce:w-auto motion-reduce:flex-col">
        {PANELS.map((p, i) => (
          <div key={p.title} className="how-card md:w-[46vw] md:shrink-0 lg:w-[38vw] motion-reduce:w-auto">
            <Tilt max={7} className="h-full">
              <article data-cursor={`0${i + 1}`} className={cn("glare flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-3xl p-7 md:min-h-[52svh] md:p-10", p.color)}>
                <span aria-hidden className="how-num display absolute -top-2 right-4 text-[34vw] opacity-20 md:text-[19vw]">
                  {i + 1}
                </span>
                <h3 className="display text-5xl md:text-7xl">{p.title}</h3>
                <p className="mt-4 max-w-sm text-lg font-medium text-pretty md:text-xl">{p.body}</p>
              </article>
            </Tilt>
          </div>
        ))}
      </div>
    </section>
  )
}
