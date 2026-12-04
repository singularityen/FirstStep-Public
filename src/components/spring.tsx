import type { ReactNode } from "react"
import { animated, useReducedMotion, useSpring } from "@react-spring/web"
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

// A number that counts to its new value instead of jumping.
export function Count({ value }: { value: number }) {
  const { n } = useSpring({ n: value, config: { tension: 120, friction: 20 } })
  return <animated.span>{n.to((v) => Math.round(v))}</animated.span>
}
