import { useEffect, useState, type FormEvent } from "react"
import { motion } from "motion/react"
import { useLenis } from "lenis/react"
import { Check, Plus, Scissors } from "lucide-react"
import { Avatar } from "@originkit/avatars/react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { World } from "@/components/World"
import { cn } from "@/lib/utils"
import { addMinutes, clock, finishPiece, remainingMs, shrinkPiece, stopTimer, type State, type Timer } from "@/lib/state"
import type { Bench } from "@/components/Workbench"

const big = "h-14 rounded-full px-8 text-base font-bold"
const RING = 2 * Math.PI * 46

// Full-screen timer. The end time is stored, so a reload or a sleeping tab
// cannot lose or stretch the countdown.
export function Focus({ state, timer, set }: Bench & { state: State; timer: Timer }) {
  const piece = state.pieces.find((p) => p.id === timer.pieceId)
  const [now, setNow] = useState(Date.now)
  const [stuck, setStuck] = useState(false) // the student said "not yet"
  const [smaller, setSmaller] = useState("")
  const left = remainingMs(timer, now)
  const up = left === 0
  const face = clock(left)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    document.title = up ? "Time. Did you finish?" : `${face} First Step`
    return () => void (document.title = "First Step")
  }, [face, up])

  // The page behind must not scroll while the clock is up.
  const lenis = useLenis()
  useEffect(() => {
    lenis?.stop()
    return () => lenis?.start()
  }, [lenis])

  const shrink = (e: FormEvent) => {
    e.preventDefault()
    set((s) => shrinkPiece(s, smaller, 5, Date.now()))
    setSmaller("")
    setStuck(false)
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Timer"
      data-lenis-prevent
      initial={{ opacity: 0, scale: 1.06 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35 }}
      data-tone="dark"
      className="fixed inset-0 z-[80] isolate flex flex-col items-center justify-between gap-6 overflow-y-auto bg-ink p-6 text-center md:p-10"
    >
      <World kind="timer" hot={up} />
      <div>
        <p className="mb-3 text-sm font-semibold tracking-widest text-flame uppercase">Right now, only this</p>
        <h2 className="display max-w-4xl text-4xl leading-[0.92] md:text-6xl">{piece?.text}</h2>
      </div>

      <div className="relative grid place-items-center">
        <svg viewBox="0 0 100 100" className="size-[min(70vw,52svh)] -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r="46" fill="none" strokeWidth="3" className="stroke-foreground/15" />
          <circle
            cx="50"
            cy="50"
            r="46"
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={RING}
            strokeDashoffset={RING * (1 - left / (timer.minutes * 60_000))}
            className={cn("transition-[stroke-dashoffset] duration-300 ease-linear", up ? "stroke-flame" : "stroke-white")}
          />
        </svg>
        <div className="absolute grid place-items-center gap-2">
          <Avatar style="buddies" name="First Step" size={72} label="First Step buddy" />
          <p role="timer" aria-label={`${face} left`} className={cn("display text-[18vw] tabular-nums md:text-[9vw]", up && "text-flame")}>
            {face}
          </p>
        </div>
      </div>

      {!up && (
        <div className="flex flex-wrap justify-center gap-3">
          <Button autoFocus className={big} onClick={() => set(finishPiece)} data-cursor="Done">
            <Check /> I finished it
          </Button>
          <Button variant="outline" className={cn(big, "border-foreground/40 bg-transparent")} onClick={() => set(stopTimer)}>
            Stop for now
          </Button>
        </div>
      )}

      {up && !stuck && (
        <div>
          <p role="alert" className="display mb-5 text-4xl md:text-5xl">Time. Did you finish?</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button autoFocus className={big} onClick={() => set(finishPiece)} data-cursor="Done">
              <Check /> Yes, done
            </Button>
            <Button variant="outline" className={cn(big, "border-foreground/40 bg-transparent")} onClick={() => setStuck(true)}>
              Not yet
            </Button>
          </div>
        </div>
      )}

      {up && stuck && (
        <div className="grid w-full max-w-xl gap-4">
          <p className="display text-3xl md:text-4xl">That's fine. Which one?</p>
          <Button className={big} onClick={() => (set((s) => addMinutes(s, 5, Date.now())), setStuck(false))}>
            <Plus /> Add 5 minutes
          </Button>
          <form onSubmit={shrink} className="grid gap-3 rounded-3xl border-2 border-foreground/25 p-4 text-left">
            <Label htmlFor="smaller" className="text-base font-semibold">What's a smaller version you could finish?</Label>
            <Input id="smaller" required maxLength={140} value={smaller} onChange={(e) => setSmaller(e.target.value)} placeholder="Write it in your words" className="h-14 rounded-2xl border-2 px-4 text-lg" />
            <Button type="submit" variant="secondary" className={big}>
              <Scissors /> Try that for 5 minutes
            </Button>
          </form>
          <Button variant="ghost" className="h-12 rounded-full font-semibold" onClick={() => set(stopTimer)}>
            Stop for now
          </Button>
        </div>
      )}
    </motion.div>
  )
}
