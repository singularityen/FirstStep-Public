import { useEffect, useRef, useState, type FormEvent } from "react"
import { motion } from "motion/react"
import { useLenis } from "lenis/react"
import { Avatar } from "@originkit/avatars/react"
import { Button } from "@astryxdesign/core/Button"
import { TextInput } from "@astryxdesign/core/TextInput"
import { Theme } from "@astryxdesign/core/theme"
import { World } from "@/components/World"
import { pencilTheme } from "@/lib/theme"
import { checkIn, dayLabel, isoDay, pause, progress, type State } from "@/lib/state"
import { PauseForm, type Bench } from "@/components/Workbench"

// Full-screen check-in for one planned day: did the piece get done? If not, the student
// says what got in the way and goes back to fix the plan.
export function CheckIn({ state, date, set, close }: Bench & { state: State; date: string; close: (why: "done" | "later" | "fix") => void }) {
  const day = state.days.find((d) => d.date === date)
  const [stuck, setStuck] = useState(false) // the student said "not yet"
  const [waiting, setWaiting] = useState(false) // the piece can't be done yet
  const [blocker, setBlocker] = useState("")
  const { done, total } = progress(state)
  const when = date === isoDay(Date.now()) ? "Today" : dayLabel(date)

  useEffect(() => {
    document.title = "Check in. First Step"
    return () => void (document.title = "First Step")
  }, [])

  // Focus the main answer whenever the question changes.
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => box.current?.querySelector<HTMLElement>("[data-cursor='Done'], input")?.focus(), [stuck])

  // The page behind must not scroll while the check-in is up.
  const lenis = useLenis()
  useEffect(() => {
    lenis?.stop()
    return () => lenis?.start()
  }, [lenis])

  const miss = (e: FormEvent) => {
    e.preventDefault()
    if (!blocker.trim()) return
    set((s) => checkIn(s, date, false, blocker))
    close("fix")
  }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Check in"
      data-lenis-prevent
      data-tone="dark"
      initial={{ clipPath: "inset(100% 0 0 0)" }}
      animate={{ clipPath: "inset(0% 0 0 0)" }}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      transition={{ duration: 0.6, ease: [0.7, 0, 0.2, 1] }}
      className="fixed inset-0 z-[80] isolate overflow-y-auto bg-graphite text-paper"
    >
      <Theme theme={pencilTheme} mode="dark">
        <World kind="timer" power={total ? done / total : 0} />
        <div ref={box} className="flex min-h-svh flex-col justify-between gap-8 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] md:p-10">
          <div className="flex items-start justify-between gap-6">
            <p className="text-xl font-semibold">
              {state.project}
              <span className="block text-steel">{when} was a day you marked available.</span>
            </p>
            <Avatar style="buddies" name="First Step" size={64} label="First Step buddy" />
          </div>

          <h2 className="display max-w-5xl text-[clamp(3rem,1rem+7vw,9rem)] leading-[0.9]">{day?.piece}</h2>

          {waiting ? (
            <div className="grid max-w-xl gap-4">
              <p className="display text-3xl md:text-4xl">Some pieces have to wait.</p>
              <div className="bg-slate p-5">
                <PauseForm size="lg" onPause={(why) => (set((s) => pause(s, date, why)), close("done"))} onCancel={() => setWaiting(false)} />
              </div>
            </div>
          ) : !stuck ? (
            <div>
              <p className="display mb-5 text-4xl md:text-5xl">Did you get it done?</p>
              <div className="flex flex-wrap gap-3">
                <Button label="Yes, done" variant="primary" size="lg" onClick={() => (set((s) => checkIn(s, date, true)), close("done"))} data-cursor="Done" />
                <Button label="Not yet" variant="secondary" size="lg" onClick={() => setStuck(true)} />
                <Button label="I can't do it yet" variant="secondary" size="lg" onClick={() => setWaiting(true)} />
                <Button label="Ask me later" variant="ghost" size="lg" onClick={() => close("later")} />
              </div>
            </div>
          ) : (
            <form onSubmit={miss} className="grid max-w-xl gap-4">
              <p className="display text-3xl md:text-4xl">That's fine. That's what testing is for.</p>
              {day?.risk && (
                <p className="text-lg text-steel">
                  You expected: {day.risk}
                  <br />
                  Your move was: {day.response}
                </p>
              )}
              <div className="bg-slate p-5">
                <TextInput label="What got in the way?" value={blocker} onChange={setBlocker} placeholder="In your words" size="lg" isRequired />
              </div>
              <div className="flex flex-wrap gap-3">
                <Button type="submit" label="Fix my plan" variant="primary" size="lg" isDisabled={!blocker.trim()} />
                <Button label="Back" variant="ghost" size="lg" onClick={() => setStuck(false)} />
              </div>
            </form>
          )}
        </div>
      </Theme>
    </motion.div>
  )
}
