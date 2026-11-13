import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react"
import { cn } from "@/lib/utils"

const TARGETS = "[data-cursor], a, button, label, [role='radio'], input, textarea"

type Mode = "free" | "link" | "label" | "text"
type Ping = { id: number; x: number; y: number }

// The pointer is a dot and a ring on springs. The ring stretches along the direction
// of travel, swells over anything pressable, turns into a labelled disc over elements
// with `data-cursor`, and thins to a bar over text fields. Each press sends out a ring.
// It takes the ink or white of the section under it (`data-tone`). Mouse only, and off
// when reduced motion is on.
export function Cursor() {
  const reduced = useReducedMotion()
  const [on, setOn] = useState(false)
  const [mode, setMode] = useState<Mode>("free")
  const [word, setWord] = useState("")
  const [dark, setDark] = useState(false) // true: ink cursor, for light sections
  const [down, setDown] = useState(false)
  const [pings, setPings] = useState<Ping[]>([])

  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  // The dot is almost glued to the pointer; the ring hangs back.
  const dx = useSpring(x, { stiffness: 1400, damping: 60, mass: 0.3 })
  const dy = useSpring(y, { stiffness: 1400, damping: 60, mass: 0.3 })
  const rx = useSpring(x, { stiffness: 320, damping: 28, mass: 0.6 })
  const ry = useSpring(y, { stiffness: 320, damping: 28, mass: 0.6 })
  const vx = useVelocity(rx)
  const vy = useVelocity(ry)
  const heading = useRef(0)
  const rotate = useTransform(() => {
    const a = vx.get()
    const b = vy.get()
    if (Math.hypot(a, b) > 60) heading.current = (Math.atan2(b, a) * 180) / Math.PI
    return heading.current
  })
  const stretch = useTransform(() => 1 + Math.min(Math.hypot(vx.get(), vy.get()) / 2600, 0.55))
  const squash = useTransform(() => 1 / stretch.get())

  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return
    const root = document.documentElement
    root.classList.add("custom-cursor")
    setOn(true)

    const move = (e: PointerEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
    }
    const over = (e: PointerEvent) => {
      const el = e.target as Element
      const hit = el.closest?.(TARGETS)
      const label = hit?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? ""
      setWord(label)
      setMode(label ? "label" : !hit ? "free" : hit.matches("input, textarea") ? "text" : "link")
      setDark(el.closest?.("[data-tone]")?.getAttribute("data-tone") === "light")
    }
    let id = 0
    const press = (e: PointerEvent) => {
      setDown(true)
      setPings((p) => [...p.slice(-3), { id: ++id, x: e.clientX, y: e.clientY }])
    }
    const lift = () => setDown(false)
    const leave = () => (x.set(-200), y.set(-200))

    window.addEventListener("pointermove", move)
    window.addEventListener("pointerover", over)
    window.addEventListener("pointerdown", press)
    window.addEventListener("pointerup", lift)
    root.addEventListener("pointerleave", leave)
    return () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerover", over)
      window.removeEventListener("pointerdown", press)
      window.removeEventListener("pointerup", lift)
      root.removeEventListener("pointerleave", leave)
      root.classList.remove("custom-cursor")
      setOn(false)
    }
  }, [reduced, x, y])

  if (!on) return null
  const spring = { type: "spring", stiffness: 420, damping: 26 } as const

  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 z-[100] transition-colors duration-200", dark ? "text-ink" : "text-white")}>
      {/* Ring: follows late, stretches with speed. */}
      <motion.div className="absolute top-0 left-0" style={{ x: rx, y: ry }}>
        <motion.div style={{ rotate, scaleX: stretch, scaleY: squash }} className="absolute">
          <motion.div
            className="absolute -translate-1/2 rounded-full border-2 border-current"
            animate={{
              width: mode === "text" ? 3 : mode === "link" ? 64 : 40,
              height: mode === "text" ? 34 : mode === "link" ? 64 : 40,
              opacity: mode === "label" ? 0 : 1,
              scale: down ? 0.7 : 1,
              backgroundColor: mode === "link" ? "color-mix(in srgb, currentColor 18%, transparent)" : mode === "text" ? "currentColor" : "color-mix(in srgb, currentColor 0%, transparent)",
            }}
            transition={spring}
          />
        </motion.div>
        {/* Disc with a word, for things that say what they do. */}
        <motion.div
          className="absolute grid size-24 -translate-1/2 place-items-center rounded-full bg-current"
          initial={false}
          animate={{ scale: mode === "label" ? (down ? 0.85 : 1) : 0 }}
          transition={spring}
        >
          <span className={cn("text-xs font-bold tracking-widest uppercase", dark ? "text-white" : "text-ink")}>{word}</span>
        </motion.div>
      </motion.div>

      {/* Dot: the true position. */}
      <motion.div className="absolute top-0 left-0" style={{ x: dx, y: dy }}>
        <motion.div className="absolute size-2 -translate-1/2 rounded-full bg-current" animate={{ scale: mode === "free" ? 1 : 0 }} transition={spring} />
      </motion.div>

      {/* A press sends out a ring from where it landed. */}
      <AnimatePresence>
        {pings.map((p) => (
          <motion.span
            key={p.id}
            className="absolute size-28 -translate-1/2 rounded-full border-2 border-current"
            style={{ left: p.x, top: p.y }}
            initial={{ scale: 0.15, opacity: 0.9 }}
            animate={{ scale: 1.5, opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            onAnimationComplete={() => setPings((all) => all.filter((q) => q.id !== p.id))}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
