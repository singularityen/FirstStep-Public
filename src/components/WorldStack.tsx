import type { ReactNode } from "react"
import {
  Shader,
  Aurora,
  Blob,
  ChromaFlow,
  CursorRipples,
  FilmGrain,
  FlowingGradient,
  Grid,
  GridDistortion,
  MagneticFilings,
  ParticleFlow,
  Ripples,
  SolidColor,
} from "shaders/react"
import type { WorldKind } from "@/components/World"

const follow = { type: "mouse-position", smoothing: 0.25, momentum: 0.3 } as const

function stack(kind: WorldKind, power: number, hot: boolean): ReactNode {
  switch (kind) {
    // Cobalt silk with a flame blob that chases the pointer; moving through it leaves ripples.
    case "hero":
      return (
        <>
          <FlowingGradient colorA="#2340ff" colorB="#1228c7" colorC="#4a66ff" colorD="#0c1b9c" colorSpace="oklch" speed={0.35} />
          <Blob colorA="#ff4a1c" colorB="#ff7a3d" highlightColor="#ffd9c7" size={0.42} deformation={0.75} softness={0.3} speed={0.6} center={follow} />
          <CursorRipples intensity={7} decay={9} radius={0.5} chromaticSplit={0.6} />
          <FilmGrain strength={0.09} />
        </>
      )
    // Graph paper that buckles under the pointer.
    case "paper":
      return (
        <>
          <SolidColor color="#e9edff" />
          <Grid color="#2340ff" cells={26} thickness={1.2} opacity={0.3} />
          <GridDistortion intensity={2.2} decay={2.5} radius={1.3} gridSize={28} />
        </>
      )
    // Dust in a fluid: the pointer plows a wake through it.
    case "deck":
      return (
        <>
          <SolidColor color="#0a0a0f" />
          <ParticleFlow colorA="#6f85ff" colorB="#ff4a1c" trails={0.35} ambient={0.25} force={1.4} swirl={32} />
        </>
      )
    // Flame liquid pushed around by the pointer.
    case "heat":
      return (
        <>
          <SolidColor color="#ff4a1c" />
          <ChromaFlow baseColor="#ff4a1c" upColor="#ffffff" downColor="#b32500" leftColor="#ffb199" rightColor="#2340ff" radius={3.5} momentum={40} />
          <FilmGrain strength={0.08} />
        </>
      )
    // Northern lights that lean toward the pointer and grow as pieces get done.
    case "bench":
      return (
        <>
          <SolidColor color="#0b1038" />
          <Aurora colorA="#2340ff" colorB="#8fa2ff" colorC="#ff4a1c" colorSpace="oklch" intensity={45 + power * 50} speed={2.5} height={140} center={{ ...follow, y: 0 }} />
          <FilmGrain strength={0.04} />
        </>
      )
    // Slow rings out from the clock; they turn warm when time is up.
    case "timer":
      return (
        <>
          <Ripples center={{ x: 0.5, y: 0.5 }} colorA={hot ? "#5c1a08" : "#141a52"} colorB="#0a0a0f" frequency={9} speed={0.3} softness={2.2} thickness={0.5} />
          <CursorRipples intensity={5} decay={10} radius={0.45} chromaticSplit={0} />
        </>
      )
    // Iron filings that swing to follow the pointer.
    case "foot":
      return (
        <>
          <SolidColor color="#0a0a0f" />
          <MagneticFilings colorA="#6f85ff" colorB="#ff4a1c" strength={2.2} reach={0.75} response={0.6} />
        </>
      )
  }
}

// Loaded on its own chunk so the page paints before the shader engine arrives.
export default function WorldStack({ kind, power, hot, onFail }: { kind: WorldKind; power: number; hot: boolean; onFail: () => void }) {
  return (
    // disableTelemetry stays on: the footer promises nothing is sent anywhere.
    <Shader disableTelemetry onUnavailable={onFail} className="absolute inset-0">
      {stack(kind, power, hot)}
    </Shader>
  )
}
