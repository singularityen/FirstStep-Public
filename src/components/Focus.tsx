import { useEffect, useRef, useState, type FormEvent } from "react"
import { motion } from "motion/react"
import { useLenis } from "lenis/react"
import { Avatar } from "@originkit/avatars/react"
import { Button } from "@astryxdesign/core/Button"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Theme } from "@astryxdesign/core/theme"
import { World } from "@/components/World"
import { pencilTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { addMinutes, clock, finishPiece, pause, remainingMs, shrinkPiece, stopDistracted, stopTimer, type State, type Timer } from "@/lib/state"
import { PauseForm, type Bench } from "@/components/Workbench"

// Full-screen timer. The end time is stored, so a reload or a sleeping tab
// cannot lose or stretch the countdown.
export function Focus({ state, timer, set }: Bench & { state: State; timer: Timer }) {
  const day = state.days.find((d) => d.date === timer.date)
  const piece = day?.piece
  const [now, setNow] = useState(Date.now)
  const [stuck, setStuck] = useState(false) // the student said "not yet"
  const [smaller, setSmaller] = useState("")
  // Off the main path: the student got distracted, or the piece can't be done yet.
  // "again" is the pre-mortem on this piece after stopping for a distraction.
  const [aside, setAside] = useState<"distracted" | "again" | "pause" | null>(null)
  const [pulled, setPulled] = useState("") // what pulled them away
  const [again, setAgain] = useState("") // picturing the next try: what pulls them away
  const [againDo, setAgainDo] = useState("") // and what they will do about it
  const left = remainingMs(timer, now)
  const total = timer.minutes * 60_000
  const up = left === 0
  const face = clock(left)
  const gone = 1 - left / total

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    document.title = up ? "Time. Did you finish?" : `${face} First Step`
    return () => void (document.title = "First Step")
  }, [face, up])

  // Focus the main answer whenever the question changes (running, then "time").
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.querySelector<HTMLButtonElement>("[data-cursor='Done']")?.focus(), [up])

  // The page behind must not scroll while the clock is up.
  const lenis = useLenis()
  useEffect(() => {
    lenis?.stop()
    return () => lenis?.start()
  }, [lenis])

  const shrink = (e: FormEvent) => {
    e.preventDefault()
    if (!smaller.trim()) return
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
      data-tone="dark"
      initial={{ clipPath: "inset(100% 0 0 0)" }}
      animate={{ clipPath: "inset(0% 0 0 0)" }}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
      className="fixed inset-0 z-[80] isolate overflow-y-auto bg-graphite text-paper"
    >
      <Theme theme={pencilTheme} mode="dark">
        <World kind="timer" power={gone} />
        <div ref={box} className="flex min-h-svh flex-col justify-between gap-8 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-10">
          <div className="flex items-start justify-between gap-6">
            <h2 className="display max-w-4xl text-4xl md:text-6xl">{piece}</h2>
            <Avatar style="buddies" name="First Step" size={64} label="First Step buddy" />
          </div>

          <div>
            <p role="timer" aria-label={`${face} left`} className={cn("display text-[24vw] leading-[0.8] tabular-nums md:text-[17vw]", up && "text-pencil")}>
              {face}
            </p>
            {/* One block per minute; they fill yellow as the minutes pass. */}
            <div aria-hidden className="mt-6 flex h-4 gap-1 md:h-6">
              {Array.from({ length: timer.minutes }, (_, i) => (
                <span key={i} className="flex-1 bg-slate">
                  <span className="block h-full origin-left bg-pencil transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${Math.min(1, Math.max(0, gone * timer.minutes - i))})` }} />
                </span>
              ))}
            </div>
          </div>

          {aside === "pause" && (
            <div className="max-w-xl bg-slate p-5">
              <p className="display mb-4 text-3xl md:text-4xl">Some pieces have to wait.</p>
              <PauseForm size="lg" onPause={(why) => set((s) => pause(s, timer.date, why))} onCancel={() => setAside(null)} />
            </div>
          )}

          {aside === "distracted" && (
            <div className="grid max-w-xl gap-4">
              <p className="display text-3xl md:text-4xl">It happens. What pulled you away?</p>
              <div className="bg-slate p-5">
                <TextInput label="What pulled you away?" isLabelHidden value={pulled} onChange={setPulled} placeholder="In your words" size="lg" hasAutoFocus isRequired />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button label="Back to it" variant="primary" size="lg" onClick={() => (setAside(null), setPulled(""))} data-cursor="Done" />
                <Button label="Pause this step" variant="secondary" size="lg" isDisabled={!pulled.trim()} onClick={() => set((s) => pause(s, timer.date, pulled))} />
                <Button label="Stop for today" variant="ghost" size="lg" isDisabled={!pulled.trim()} onClick={() => setAside("again")} />
              </div>
              <p className="text-steel">Stopping for today counts as a miss. You picture the next try first, then fix your plan.</p>
            </div>
          )}

          {aside === "again" && (
            <div className="grid max-w-xl gap-4">
              <p className="display text-3xl md:text-4xl">Picture your next try at this. It gets pulled away again.</p>
              <p className="text-steel">
                This time it was: {pulled.trim()}
                {day?.risk && (
                  <span className="block">
                    You'd planned for: {day.risk}
                  </span>
                )}
              </p>
              <div className="grid gap-4 bg-slate p-5">
                <TextInput label="What would pull you away?" value={again} onChange={setAgain} placeholder="In your words" size="lg" hasAutoFocus isRequired />
                <TextInput label="What will you do so it doesn't?" value={againDo} onChange={setAgainDo} placeholder="Your move" size="lg" isRequired />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button label="Stop and fix my plan" variant="primary" size="lg" isDisabled={!again.trim() || !againDo.trim()} onClick={() => set((s) => stopDistracted(s, timer.date, pulled, again, againDo))} data-cursor="Done" />
                <Button label="Back" variant="ghost" size="lg" onClick={() => setAside("distracted")} />
              </div>
            </div>
          )}

          {!up && !aside && (
            <div className="flex flex-wrap gap-3">
              <Button label="I finished it" variant="primary" size="lg" onClick={() => set(finishPiece)} data-cursor="Done" />
              <Button label="I got distracted" variant="secondary" size="lg" onClick={() => setAside("distracted")} />
              <Button label="Pause this step" variant="secondary" size="lg" onClick={() => setAside("pause")} />
              <Button label="Stop for now" variant="ghost" size="lg" onClick={() => set(stopTimer)} />
            </div>
          )}

          {up && !stuck && !aside && (
            <div>
              <p role="alert" className="display mb-5 text-4xl md:text-5xl">Time. Did you finish?</p>
              <div className="flex flex-wrap gap-3">
                <Button label="Yes, done" variant="primary" size="lg" onClick={() => set(finishPiece)} data-cursor="Done" />
                <Button label="Not yet" variant="secondary" size="lg" onClick={() => setStuck(true)} />
                <Button label="I got distracted" variant="secondary" size="lg" onClick={() => setAside("distracted")} />
              </div>
            </div>
          )}

          {up && stuck && !aside && (
            <div className="grid max-w-xl gap-4">
              <p className="display text-3xl md:text-4xl">That's fine. Which one?</p>
              <Button label="Add 5 minutes" variant="primary" size="lg" onClick={() => (set((s) => addMinutes(s, 5, Date.now())), setStuck(false))} />
              <form onSubmit={shrink} className="grid gap-3 bg-slate p-5">
                <TextInput label="What's a smaller version you could finish?" value={smaller} onChange={setSmaller} placeholder="Write it in your words" size="lg" isRequired />
                <Button type="submit" label="Try that for 5 minutes" variant="secondary" size="lg" />
              </form>
              <Button label="I can't do it yet: pause this step" variant="secondary" size="lg" onClick={() => setAside("pause")} />
              <Button label="Stop for now" variant="ghost" size="lg" onClick={() => set(stopTimer)} />
            </div>
          )}
        </div>
      </Theme>
    </motion.div>
  )
}
