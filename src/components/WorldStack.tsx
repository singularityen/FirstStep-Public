import type { ReactNode } from "react"
import { Shader, Circle, ContourLines, CursorTrail, Dither, DotGrid, GridDistortion, Pixelate, SolidColor, Stripes, CursorRipples } from "shaders/react"
import type { WorldKind } from "@/components/World"

const follow = { type: "mouse-position", smoothing: 0.2, momentum: 0.25 } as const
const lazy = { type: "mouse-position", smoothing: 0.6, momentum: 0.1 } as const

// Print, not glow: every world is flat colour plus one printing process that answers the pointer.
function stack(kind: WorldKind, power: number): ReactNode {
  switch (kind) {
    // Pencil shading follows the pointer across the yellow stage.
    case "stage":
      return (
        <>
          <SolidColor color="#ffc61a" />
          <Dither pattern="bayer4" pixelSize={4} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#1d1d20">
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
            <Circle center={follow} radius={0.42} softness={1} color="#5b5b64" />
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
          <Dither pattern="bayer4" pixelSize={3} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#1d1d20">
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
          <Dither pattern="bayer8" pixelSize={5} threshold={0.4} colorMode="custom" colorA="transparent" colorB="#ffc61a">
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

// Loaded on its own chunk so the page paints before the shader engine arrives.
export default function WorldStack({ kind, power, onFail }: { kind: WorldKind; power: number; onFail: () => void }) {
  return (
    // disableTelemetry stays on: the footer promises nothing is sent anywhere.
    <Shader disableTelemetry onUnavailable={onFail} className="absolute inset-0">
      {stack(kind, power)}
    </Shader>
  )
}
