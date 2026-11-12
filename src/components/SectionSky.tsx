import { useState, type ReactNode } from "react"
import { Shader, FlowingGradient, FloatingParticles, Aurora, Swirl, ChromaFlow, Godrays, FilmGrain, CursorTrail } from "shaders/react"
import { motionOk } from "@/lib/gsap"
import { cn } from "@/lib/utils"

// Each section has its own shader. Put <SectionSky> first inside a `relative isolate`
// section; it fills that section and sits behind its content.
export type Sky = "stars" | "aurora" | "swirl" | "flow" | "sunrise" | "dusk"

// Still gradient under each shader: shows alone without a GPU or with reduced motion.
const STILL: Record<Sky, string> = {
  stars: "radial-gradient(90% 70% at 15% 10%, #2a1a8f, transparent 60%), radial-gradient(80% 70% at 90% 90%, #6d4aff, transparent 60%)",
  aurora: "radial-gradient(120% 60% at 50% 0%, #6d4aff, transparent 65%), radial-gradient(80% 50% at 80% 10%, #ff4f7b, transparent 60%)",
  swirl: "radial-gradient(90% 80% at 85% 30%, #3a22b8, transparent 60%), radial-gradient(70% 60% at 10% 90%, #7a2a8f, transparent 60%)",
  flow: "radial-gradient(100% 70% at 50% 100%, #ff4f7b, transparent 60%), radial-gradient(70% 60% at 10% 10%, #5a1f6e, transparent 60%)",
  sunrise: "radial-gradient(120% 70% at 50% 110%, #ff9248, transparent 60%), radial-gradient(60% 40% at 50% 100%, #ff4f7b, transparent 60%)",
  dusk: "radial-gradient(100% 80% at 50% 0%, #2a1a8f, transparent 65%), radial-gradient(70% 60% at 90% 100%, #1f3a6e, transparent 60%)",
}

// The shader stack for each sky. Every one is a different look.
function stack(sky: Sky): ReactNode {
  switch (sky) {
    case "stars":
      return (
        <>
          <FlowingGradient colorA="#0b0b14" colorB="#2a1a8f" colorC="#6d4aff" colorD="#150d45" colorSpace="oklch" speed={0.3} distortion={{ type: "mouse", axis: "x", outputMin: 0.25, outputMax: 1, smoothing: 0.2, momentum: 0.25 }} />
          <FloatingParticles particleColor="#ffffff" count={700} particleSize={1} softness={0.6} speed={0.08} twinkle={0.9} cursorStrength={0.6} />
        </>
      )
    case "aurora":
      return <Aurora colorA="#6d4aff" colorB="#ff4f7b" colorC="#ff9248" colorSpace="oklch" intensity={70} speed={3} height={150} />
    case "swirl":
      return <Swirl colorA="#1a1060" colorB="#8a2f9e" colorSpace="oklch" speed={0.6} detail={1.4} blend={40} />
    case "flow":
      return <ChromaFlow baseColor="#2a1a8f" upColor="#4cc9ff" downColor="#6d4aff" leftColor="#ff4f7b" rightColor="#ff9248" radius={3.5} momentum={40} />
    case "sunrise":
      return (
        <>
          <Godrays center={{ x: 0.5, y: 1 }} rayColor="#ff9248" backgroundColor="#0b0b14" density={0.4} intensity={0.7} spotty={0.4} speed={0.5} />
          <FilmGrain strength={0.04} />
        </>
      )
    case "dusk":
      return <FlowingGradient colorA="#0b0b14" colorB="#1f3a6e" colorC="#4cc9ff" colorD="#2a1a8f" colorSpace="oklch" speed={0.2} />
  }
}

export function SectionSky({ sky, className }: { sky: Sky; className?: string }) {
  const [gpu, setGpu] = useState(motionOk)
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-ink", className)}>
      <div className="absolute inset-0 opacity-70" style={{ background: STILL[sky] }} />
      {/* disableTelemetry stays on: the footer promises nothing is sent anywhere. */}
      {gpu && (
        <Shader disableTelemetry onUnavailable={() => setGpu(false)} className="absolute inset-0">
          {stack(sky)}
          <CursorTrail colorA="#4cc9ff" colorB="#ff9248" />
        </Shader>
      )}
      <div className="absolute inset-0 bg-ink/40" />
    </div>
  )
}
