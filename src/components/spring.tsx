import type { ReactNode } from "react"
import { animated, to, useReducedMotion, useSpring } from "@react-spring/web"
import { cn } from "@/lib/utils"

// Pulls its child toward the pointer, then lets it spring back.
export function Magnetic({ children, strength = 0.35, className }: { children: ReactNode; strength?: number; className?: string }) {
  const reduced = useReducedMotion()
  const [style, api] = useSpring(() => ({ x: 0, y: 0, config: { tension: 220, friction: 12 } }))
  return (
    <animated.span
      className={cn("inline-block", className)}
      style={style}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return
        const r = e.currentTarget.getBoundingClientRect()
        api.start({ x: (e.clientX - r.left - r.width / 2) * strength, y: (e.clientY - r.top - r.height / 2) * strength })
      }}
      onPointerLeave={() => api.start({ x: 0, y: 0 })}
    >
      {children}
    </animated.span>
  )
}

// Tips a card toward the pointer in 3D.
export function Tilt({ children, max = 10, className }: { children: ReactNode; max?: number; className?: string }) {
  const reduced = useReducedMotion()
  const [{ rx, ry, s }, api] = useSpring(() => ({ rx: 0, ry: 0, s: 1, config: { tension: 260, friction: 18 } }))
  return (
    <animated.div
      className={cn("will-change-transform", className)}
      style={{ transform: to([rx, ry, s], (x, y, k) => `perspective(900px) rotateX(${x}deg) rotateY(${y}deg) scale(${k})`) }}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return
        const r = e.currentTarget.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width - 0.5
        const py = (e.clientY - r.top) / r.height - 0.5
        // Children can paint a highlight where the pointer is (see `.glare` in index.css).
        e.currentTarget.style.setProperty("--mx", `${(px + 0.5) * 100}%`)
        e.currentTarget.style.setProperty("--my", `${(py + 0.5) * 100}%`)
        api.start({ rx: -py * max, ry: px * max, s: 1.02 })
      }}
      onPointerLeave={() => api.start({ rx: 0, ry: 0, s: 1 })}
    >
      {children}
    </animated.div>
  )
}

// A number that counts to its new value instead of jumping.
export function Count({ value }: { value: number }) {
  const { n } = useSpring({ n: value, config: { tension: 120, friction: 20 } })
  return <animated.span>{n.to((v) => Math.round(v))}</animated.span>
}
