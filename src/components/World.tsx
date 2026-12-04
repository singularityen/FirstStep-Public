import { lazy, Suspense, useState } from "react"
import { motionOk } from "@/lib/gsap"

const WorldStack = lazy(() => import("@/components/WorldStack"))

// Every section is its own world: a flat field and one shader that answers the pointer.
// Put <World> first inside a `relative isolate` section.
export type WorldKind = "stage" | "dots" | "grid" | "scribble" | "ruled" | "timer" | "foot"

// Flat fallbacks: what you see with no GPU, with reduced motion, and while the shader chunk loads.
const STILL: Record<WorldKind, string> = {
  stage: "#ffc61a",
  dots: "radial-gradient(#3a3a41 1.5px, transparent 1.6px) 0 0 / 22px 22px, #1d1d20",
  grid: "radial-gradient(#a9a9ae 1.4px, transparent 1.5px) 0 0 / 34px 34px, #ececec",
  scribble: "#ffc61a",
  ruled: "repeating-linear-gradient(#ffffff 0 39px, #d6d6da 39px 40px)",
  timer: "#1d1d20",
  foot: "#1d1d20",
}

export function World({ kind, power = 0 }: { kind: WorldKind; power?: number }) {
  const [gpu, setGpu] = useState(motionOk)
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" style={{ background: STILL[kind] }}>
      {gpu && (
        <Suspense fallback={null}>
          <WorldStack kind={kind} power={power} onFail={() => setGpu(false)} />
        </Suspense>
      )}
    </div>
  )
}
