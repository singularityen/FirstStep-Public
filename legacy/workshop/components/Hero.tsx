import { useRef, useState } from "react"
import { ArrowDown } from "lucide-react"
import { Shader, FlowingGradient, FilmGrain } from "shaders/react"
import { Button } from "@/components/ui/button"
import { gsap, SplitText, useGSAP, MOTION_OK } from "@/lib/gsap"

export function Hero() {
  const root = useRef<HTMLElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [fallback, setFallback] = useState(false)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(title.current, { type: "lines,words", mask: "lines" })
        gsap
          .timeline({ defaults: { ease: "power4.out" } })
          .from(split.words, { yPercent: 110, duration: 1.1, stagger: 0.06 })
          .from(".hero-fade", { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.1 }, "-=0.7")

        // Soft light that trails the pointer.
        const xTo = gsap.quickTo(".hero-glow", "x", { duration: 0.8, ease: "power3" })
        const yTo = gsap.quickTo(".hero-glow", "y", { duration: 0.8, ease: "power3" })
        const move = (e: PointerEvent) => {
          const r = root.current?.getBoundingClientRect()
          if (!r) return
          xTo(e.clientX - r.left)
          yTo(e.clientY - r.top)
        }
        root.current?.addEventListener("pointermove", move)
        return () => {
          root.current?.removeEventListener("pointermove", move)
          split.revert()
        }
      })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="top" className="relative isolate flex min-h-svh items-center overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_30%_20%,#ca9afa55,transparent_60%),radial-gradient(ellipse_at_80%_70%,#d9522255,transparent_55%),#0c0a0f]"
      />
      {!fallback && (
        <Shader disableTelemetry onUnavailable={() => setFallback(true)} className="absolute inset-0 -z-10">
          <FlowingGradient
            colorA="#0c0a0f"
            colorB="#ca9afa"
            colorC="#d95222"
            colorD="#dacf8a"
            colorSpace="oklch"
            speed={0.3}
            distortion={{ type: "mouse", axis: "x", outputMin: 0.3, outputMax: 0.9, smoothing: 0.2, momentum: 0.2 }}
          />
          <FilmGrain strength={0.04} />
        </Shader>
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-background/30 via-background/40 to-background" />
      <div
        aria-hidden
        className="hero-glow pointer-events-none absolute top-0 left-0 -z-10 size-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-lilac/25 blur-3xl"
      />

      <div className="mx-auto w-full max-w-5xl px-4 pt-24 sm:px-6">
        <p className="hero-fade mb-6 inline-flex rounded-full border border-white/15 bg-black/20 px-3 py-1 text-xs font-medium tracking-wide text-foreground/80 backdrop-blur">
          Design thinking workshop
        </p>
        <h1 ref={title} className="max-w-4xl text-6xl leading-[0.95] font-semibold tracking-tighter text-balance sm:text-8xl">
          Prototype &amp; Test
        </h1>
        <p className="hero-fade mt-8 max-w-xl text-lg text-pretty text-foreground/80">
          Check your idea, build a low fidelity prototype, test it with real people and reflect on what you learned.
          Everything saves in this browser as you go.
        </p>
        <div className="hero-fade mt-10">
          <Button asChild size="lg" className="rounded-full px-6">
            <a href="#gate">
              Start with your idea <ArrowDown />
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
