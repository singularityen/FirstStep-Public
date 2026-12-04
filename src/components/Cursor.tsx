import { useEffect, useState } from "react"
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react"
import { cn } from "@/lib/utils"

const TARGETS = "[data-cursor], a, button, label, [role='radio'], [role='tab'], input, textarea"

type Mode = "free" | "link" | "label" | "text"
type Stamp = { id: number; x: number; y: number }

// The pointer is a stair step: a square on the pointer and a second square one step
// down and to the left on a looser spring, so moving pulls the step apart and stopping
// sets it back. Over anything pressable the two close into one block; over `data-cursor`
// the block carries the word; over a text field it is a caret. A press stamps a square.
// Graphite on light sections, pencil yellow on dark ones. Mouse only; off under reduced motion.
export function Cursor() {
  const reduced = useReducedMotion()
  const [on, setOn] = useState(false)
  const [mode, setMode] = useState<Mode>("free")
  const [word, setWord] = useState("")
  const [light, setLight] = useState(true)
  const [down, setDown] = useState(false)
  const [away, setAway] = useState(false)
  const [stamps, setStamps] = useState<Stamp[]>([])

  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const ax = useSpring(x, { stiffness: 1500, damping: 70, mass: 0.3 })
  const ay = useSpring(y, { stiffness: 1500, damping: 70, mass: 0.3 })
  const bx = useSpring(x, { stiffness: 260, damping: 26, mass: 0.7 })
  const by = useSpring(y, { stiffness: 260, damping: 26, mass: 0.7 })
  const free = mode === "free"
  // At rest the trailing square sits one step down-left of the lead.
  const tx = useTransform(bx, (v) => v - (free ? 11 : 0))
  const ty = useTransform(by, (v) => v + (free ? 11 : 0))

  useEffect(() => {
    if (reduced || !window.matchMedia("(pointer: fine)").matches) return
    const root = document.documentElement
    root.classList.add("custom-cursor")
    setOn(true)
    const move = (e: PointerEvent) => (x.set(e.clientX), y.set(e.clientY))
    const over = (e: PointerEvent) => {
      const el = e.target as Element
      const hit = el.closest?.(TARGETS)
      const label = hit?.closest("[data-cursor]")?.getAttribute("data-cursor") ?? ""
      setWord(label)
      setMode(label ? "label" : !hit ? "free" : hit.matches("input, textarea") ? "text" : "link")
      setLight(el.closest?.("[data-tone]")?.getAttribute("data-tone") !== "dark")
      setAway(!!el.closest?.(":popover-open")) // the native cursor shows there instead (index.css)
    }
    let id = 0
    const press = (e: PointerEvent) => {
      setDown(true)
      setStamps((s) => [...s.slice(-3), { id: ++id, x: e.clientX, y: e.clientY }])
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
  const ink = light ? "bg-graphite text-pencil" : "bg-pencil text-graphite"
  const size =
    mode === "label" ? { width: Math.max(72, word.length * 11 + 36), height: 40 } : mode === "link" ? { width: 44, height: 44 } : mode === "text" ? { width: 3, height: 30 } : { width: 12, height: 12 }

  return (
    <div aria-hidden className={cn("pointer-events-none fixed inset-0 z-[100]", away && "invisible")}>
      {/* The trailing square: hidden while the lead is a block or a caret. */}
      <motion.div style={{ x: tx, y: ty }} className="absolute top-0 left-0">
        <motion.div animate={{ scale: free ? 1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} className={cn("-mt-1.5 -ml-1.5 size-3", ink)} />
      </motion.div>
      <motion.div style={{ x: ax, y: ay }} className="absolute top-0 left-0">
        <motion.div
          animate={{ ...size, x: -size.width / 2, y: -size.height / 2, scale: down ? 0.82 : 1 }}
          transition={{ type: "spring", stiffness: 520, damping: 34 }}
          className={cn("grid place-items-center overflow-hidden text-sm font-bold whitespace-nowrap", ink, mode === "label" && "step-tip")}
        >
          {mode === "label" && word}
        </motion.div>
      </motion.div>
      <AnimatePresence>
        {stamps.map((s) => (
          <motion.span
            key={s.id}
            initial={{ scale: 0.2, opacity: 0.9 }}
            animate={{ scale: 1.6, opacity: 0, rotate: 90 }}
            transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
            onAnimationComplete={() => setStamps((all) => all.filter((t) => t.id !== s.id))}
            className={cn("absolute -mt-5 -ml-5 size-10 border-[3px]", light ? "border-graphite" : "border-pencil")}
            style={{ left: s.x, top: s.y }}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
