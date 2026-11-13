import { lazy, Suspense, useState } from "react"
import { motionOk } from "@/lib/gsap"

const WorldStack = lazy(() => import("@/components/WorldStack"))

// Every section is its own world: one flat color and one shader that answers the pointer.
// Put <World> first inside a `sheet` (or any `relative isolate`) section.
export type WorldKind = "hero" | "paper" | "deck" | "heat" | "bench" | "timer" | "foot"

// Flat fallbacks: what you see with no GPU, with reduced motion, and while the shader chunk loads.
const STILL: Record<WorldKind, string> = {
  hero: "radial-gradient(60% 50% at 75% 35%, #ff4a1c 0%, transparent 60%), #2340ff",
  paper: "linear-gradient(#2340ff22 1px, transparent 1px) 0 0 / 100% 3rem, linear-gradient(90deg, #2340ff22 1px, transparent 1px) 0 0 / 3rem 100%, #e9edff",
  deck: "radial-gradient(70% 60% at 20% 80%, #131a5c, transparent 65%), #0a0a0f",
  heat: "radial-gradient(70% 60% at 80% 100%, #ff7a55, transparent 65%), #ff4a1c",
  bench: "radial-gradient(110% 60% at 50% 0%, #2340ff, transparent 70%), #0b1038",
  timer: "radial-gradient(50% 50% at 50% 50%, #141a52, transparent 70%), #0a0a0f",
  foot: "radial-gradient(80% 70% at 50% 110%, #2340ff, transparent 65%), #0a0a0f",
}

export function World({ kind, power = 0, hot = false }: { kind: WorldKind; power?: number; hot?: boolean }) {
  const [gpu, setGpu] = useState(motionOk)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: STILL[kind] }}>
      {gpu && (
        <Suspense fallback={null}>
          <WorldStack kind={kind} power={power} hot={hot} onFail={() => setGpu(false)} />
        </Suspense>
      )}
    </div>
  )
}
