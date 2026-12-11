import type { CSSProperties, ReactNode } from "react"
import { Shader, Circle, ContourLines, CursorTrail, Dither, DotGrid, GridDistortion, Pixelate, SolidColor, Stripes, CursorRipples } from "shaders/react"
import type { WorldKind } from "@/components/World"

const follow = { type: "mouse-position", smoothing: 0.2, momentum: 0.25 } as const
const lazy = { type: "mouse-position", smoothing: 0.6, momentum: 0.1 } as const

// How much smaller than its section each world's canvas is drawn, then scaled back up with
// hard pixel edges. Dither cells are counted in canvas pixels, so a world drawn 1/n size with
// pixelSize 1 shows the same n-pixel cells as full size with pixelSize n, at 1/n² the GPU work.
// Worlds with thin lines (grid, ruled, foot) stay full size so the lines stay sharp.
const SHRINK: Record<WorldKind, number> = { stage: 4, dots: 2, grid: 1, scribble: 3, ruled: 1, timer: 5, foot: 1 }

// Print, not glow: every world is flat colour plus one printing process that answers the pointer.
function stack(kind: WorldKind, power: number): ReactNode {
  switch (kind) {
    // Pencil shading follows the pointer across the yellow stage.
    case "stage":
      return (
        <>
          <SolidColor color="#ffc61a" />
          <Dither pattern="bayer4" pixelSize={1} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#1d1d20">
            <SolidColor color="#000000" />
            <Circle center={follow} radius={0.55} softness={0.85} color="#ffffff" />
          </Dither>
        </>
      )
    // A glow broken into square tiles follows the pointer, like light through graph paper.
    case "dots":
      return (
        <>
          <SolidColor color="#1d1d20" />
          <Pixelate scale={36} gap={0.18}>
            <Circle center={follow} radius={0.42} softness={1} color="#ececec" />
          </Pixelate>
        </>
      )
    // Dot-grid notebook paper that buckles under the pointer.
    case "grid":
      return (
        <>
          <SolidColor color="#ececec" />
          <DotGrid color="#a9a9ae" density={42} dotSize={0.16} />
          <GridDistortion intensity={2} decay={2.4} radius={1.1} gridSize={30} />
        </>
      )
    // The pointer scribbles in graphite; the scribble fades like a light pencil line.
    case "scribble":
      return (
        <>
          <SolidColor color="#ffc61a" />
          <Dither pattern="bayer4" pixelSize={1} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#1d1d20">
            <SolidColor color="#000000" />
            <CursorTrail colorA="#ffffff" colorB="#808080" radius={0.7} length={1.1} shrink={1} softness={0.6} />
          </Dither>
        </>
      )
    // Ruled paper that ripples where the pointer moves.
    case "ruled":
      return (
        <>
          <Stripes colorA="#ffffff" colorB="#d6d6da" angle={90} density={22} balance={0.95} speed={0} />
          <CursorRipples intensity={4} decay={10} radius={0.4} chromaticSplit={0} />
        </>
      )
    // A yellow disc of pencil shading that grows as the minutes pass.
    case "timer":
      return (
        <>
          <SolidColor color="#1d1d20" />
          <Dither pattern="bayer8" pixelSize={1} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#ffc61a">
            <SolidColor color="#000000" />
            <Circle center={lazy} radius={0.15 + power * 1.3} softness={0.9} color="#ffffff" />
          </Dither>
        </>
      )
    // Contour lines ring the pointer like a map of a climb.
    case "foot":
      return (
        <>
          <SolidColor color="#1d1d20" />
          <ContourLines levels={16} lineWidth={1.6} colorMode="custom" lineColor="#55555c" backgroundColor="transparent">
            <SolidColor color="#000000" />
            <Circle center={follow} radius={1.3} softness={1} color="#ffffff" />
          </ContourLines>
        </>
      )
  }
}

// The canvas box is 1/n of the section (plus a pixel so rounding never leaves a seam) and scaled
// n times from its corner. The shader reads its size from layout, so it draws 1/n the pixels;
// pointer positions still line up because it maps them through the scaled box.
const shrunk = (n: number): CSSProperties =>
  n === 1 ? { width: "100%", height: "100%" } : { width: `calc(100% / ${n} + 1px)`, height: `calc(100% / ${n} + 1px)`, transform: `scale(${n})`, transformOrigin: "0 0", imageRendering: "pixelated" }

// Loaded on its own chunk so the page paints before the shader engine arrives.
export default function WorldStack({ kind, power, onFail }: { kind: WorldKind; power: number; onFail: () => void }) {
  return (
    // disableTelemetry stays on: the footer promises nothing is sent anywhere.
    <Shader disableTelemetry onUnavailable={onFail} className="absolute top-0 left-0" style={shrunk(SHRINK[kind])}>
      {stack(kind, power)}
    </Shader>
  )
}
