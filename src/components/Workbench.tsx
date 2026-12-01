import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { TextInput } from "@astryxdesign/core/TextInput"
import { World } from "@/components/World"
import { burst, gsap, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"
import {
  MINUTES,
  begin,
  canMap,
  canPlan,
  dayLabel,
  daysLeft,
  dueLabel,
  initialState,
  isoDay,
  openDays,
  openPieces,
  pause,
  pending,
  planDays,
  progress,
  resume,
  setDay,
  startTimer,
  step,
  turnIn,
  type Day,
  type State,
} from "@/lib/state"

export type Bench = { state: State; set: (fn: (s: State) => State) => void }
type Iso = NonNullable<ComponentProps<typeof DateInput>["value"]>

const swap = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -24 }, transition: { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] } } as const
const STEPS = ["setup", "days", "plan", "test", "done"] as const

export function Workbench({ state, set, ask }: Bench & { ask: (date: string) => void }) {
  const root = useRef<HTMLElement>(null)
  const climb = useRef<HTMLDivElement>(null)
  const current = step(state)
  const { done } = progress(state)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from(".bench-in", { y: 40, autoAlpha: 0, stagger: 0.1, duration: 0.9, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "top 70%", once: true } })
      })
    },
    { scope: root },
  )

  // Squares of paper fly off the staircase each time a safe day gets done.
  const before = useRef(done)
  useEffect(() => {
    if (done > before.current && climb.current) burst(climb.current)
    before.current = done
  }, [done])

  return (
    <section ref={root} id="bench" data-tone="light" className="relative isolate overflow-clip px-5 py-28 text-graphite md:px-10 md:py-40">
      <World kind="ruled" />
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <h2 className="rise display text-[clamp(2.5rem,1rem+4.4vw,5.5rem)] md:col-span-7">Your project, day by day.</h2>
        <p className="bench-in text-lg leading-relaxed md:col-span-4 md:col-start-9 md:text-xl">Every day before it's due is a step. You mark the safe ones and plan your own work on them. It all stays in this browser.</p>
      </div>

      <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-2 lg:gap-16">
        <div ref={climb} className="bench-in relative min-w-0">
          <Climb state={state} />
        </div>
        <div id="steps" className="bench-in flex min-w-0 scroll-mt-10 flex-col">
          <Stepper activeStep={STEPS.indexOf(current)} label="Your steps">
            <Step step={0} label="Name it" />
            <Step step={1} label="Map your days" />
            <Step step={2} label="Plan" />
            <Step step={3} label="Test" />
            <Step step={4} label="Turned in" />
          </Stepper>
          <div className="mt-10 grow">
            {current !== "setup" && current !== "done" && <Named state={state} />}
            <AnimatePresence mode="wait">
              <motion.div key={current} {...swap}>
                {/* Keyed so answers given in the hero restart it at the first open question. */}
                {current === "setup" && <Setup key={state.project + state.due} state={state} set={set} />}
                {current === "days" && <Days state={state} set={set} />}
                {current === "plan" && <Plan state={state} set={set} />}
                {current === "test" && <Test state={state} set={set} ask={ask} />}
                {current === "done" && <Done state={state} set={set} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

// One step per day toward the due date. Distracting days sit dark, safe days light,
// done days yellow, and the yellow square stands on the latest one done.
function dayLook(d: Day | undefined) {
  if (!d || d.safe === null) return "bg-slate"
  if (d.result === "done") return "bg-pencil"
  if (d.result === "missed") return "bg-lead"
  if (d.paused) return "bg-steel"
  if (!d.safe) return "bg-slate outline-1 -outline-offset-1 outline-lead"
  return d.piece.trim() ? "bg-paper" : "bg-steel"
}

function dayLine(d: Day) {
  const parts = [dayLabel(d.date)]
  if (d.piece.trim()) parts.push(d.piece)
  else if (d.going.trim()) parts.push(d.going)
  if (d.distraction.trim()) parts.push(`watch out for ${d.distraction}`)
  if (d.result) parts.push(d.result === "done" ? "done" : `missed (${d.blocker})`)
  else if (d.paused) parts.push(`paused (${d.paused})`)
  return parts.join(", ")
}

function Climb({ state }: { state: State }) {
  const [hover, setHover] = useState<string | null>(null)
  const days = state.days
  const n = Math.max(days.length, 5)
  const top = days.reduce((at, d, i) => (d.result === "done" ? i : at), -1)
  const shown = days.find((d) => d.date === hover)
  const { done, total } = progress(state)
  return (
    <figure className="m-0">
      <div className="relative aspect-square bg-graphite p-6 text-paper md:p-10">
        <p className="relative z-10 text-lg font-semibold">
          {state.project || "Your project"}
          <span className="block text-steel">{state.due ? `Due ${dueLabel(state.due, Date.now())}` : "No due date yet"}</span>
        </p>
        <div className="absolute inset-x-6 bottom-6 top-28 flex items-end gap-1 md:inset-x-10 md:bottom-10 md:top-36" onPointerLeave={() => setHover(null)}>
          <LayoutGroup>
            {Array.from({ length: n }, (_, i) => {
              const d = days[i]
              return (
                <motion.div
                  key={d?.date ?? `empty-${i}`}
                  layout
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ type: "spring", stiffness: 220, damping: 24, delay: Math.min(i, 20) * 0.03 }}
                  onPointerEnter={() => d && setHover(d.date)}
                  aria-label={d ? dayLine(d) : undefined}
                  role={d ? "img" : undefined}
                  className={cn("relative flex-1 origin-bottom", dayLook(d), d && hover === d.date && "outline-4 outline-pencil")}
                  style={{ height: `${((i + 1) / n) * 100}%` }}
                >
                  {i === top && <motion.span layoutId="you" className="absolute -top-[1.6rem] left-1/2 size-5 -translate-x-1/2 bg-pencil" transition={{ type: "spring", stiffness: 300, damping: 22 }} />}
                </motion.div>
              )
            })}
          </LayoutGroup>
        </div>
      </div>
      <figcaption aria-live="polite" className="mt-4 min-h-14 text-lg font-semibold">
        {shown ? dayLine(shown) : total ? `${done} of ${total} safe days done.` : days.length ? `${days.length} ${days.length === 1 ? "day" : "days"} to look at. Which ones are safe?` : "No days yet. Name your project and its due date."}
      </figcaption>
    </figure>
  )
}

const ASKS = [
  { key: "project", q: "What's the project?", hint: "History essay, science fair, portfolio" },
  { key: "due", q: "When is it due?", hint: "" },
] as const

// Two short questions, one at a time, starting at the first one not answered yet.
function Setup({ state, set }: Bench) {
  const [draft, setDraft] = useState({ project: state.project, due: state.due })
  const [i, setI] = useState(() => Math.max(0, ASKS.findIndex((a) => !draft[a.key])))
  const ask = ASKS[i]
  const value = draft[ask.key]
  const left = draft.due ? daysLeft(draft.due, Date.now()) : 0

  const next = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim() || (ask.key === "due" && left < 0)) return
    if (i < ASKS.length - 1) setI(i + 1)
    else set((s) => begin(s, draft.project, draft.due, Date.now()))
  }

  return (
    <form onSubmit={next}>
      <AnimatePresence mode="wait">
        <motion.div key={ask.key} {...swap} className="grid gap-6">
          <h3 className="display text-5xl md:text-6xl">{ask.q}</h3>
          {ask.key === "due" ? (
            <DateInput label={ask.q} isLabelHidden value={(draft.due || undefined) as Iso | undefined} onChange={(v) => setDraft({ ...draft, due: v ?? "" })} min={isoDay(Date.now()) as Iso} format="date_weekday" size="lg" isRequired />
          ) : (
            <TextInput label={ask.q} isLabelHidden hasAutoFocus={i > 0} value={value} onChange={(v) => setDraft({ ...draft, [ask.key]: v })} placeholder={ask.hint} size="lg" isRequired />
          )}
          {ask.key === "due" && draft.due && <p className="text-lg">{left < 0 ? "That date has passed. Pick the day it is really due." : `That is ${dueLabel(draft.due, Date.now())}.`}</p>}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" label={i < ASKS.length - 1 ? "Next" : "Map my days"} variant="primary" size="lg" isDisabled={!value.trim() || (ask.key === "due" && left < 0)} data-cursor="Next" />
        {i > 0 && <Button label="Back" variant="ghost" size="lg" onClick={() => setI(i - 1)} />}
      </div>
    </form>
  )
}

// The first step, filled in with what the student typed (here or in the hero), kept above the step they are on.
function Named({ state }: { state: State }) {
  return (
    <dl className="step-tip mb-10 grid gap-1 bg-chalk p-5 sm:grid-cols-2">
      <div>
        <dt className="font-semibold text-lead">{ASKS[0].q}</dt>
        <dd className="text-xl font-bold">{state.project}</dd>
      </div>
      <div>
        <dt className="font-semibold text-lead">{ASKS[1].q}</dt>
        <dd className="text-xl font-bold">
          {dayLabel(state.due)}, {dueLabel(state.due, Date.now())}
        </dd>
      </div>
    </dl>
  )
}

const PASSES = [
  { q: "What's going on each day before it's due?", note: "School, practice, plans, anything. Leave a day blank if it's empty." },
  { q: "Which days will you probably get distracted, and by what?", note: "Be honest. Leave it blank if nothing will pull you away." },
  { q: "Which days are safe to work?", note: "You know your days. Mark each one." },
]

// Three passes over the same days, one question at a time. The student makes every call.
function Days({ state, set }: Bench) {
  const today = isoDay(Date.now())
  const [pass, setPass] = useState(0)
  const days = openDays(state, today)
  const p = PASSES[pass]
  const last = pass === PASSES.length - 1

  return (
    <div>
      <AnimatePresence mode="wait">
        <motion.div key={pass} {...swap}>
          <p className="font-semibold text-lead">Question {pass + 1} of {PASSES.length}</p>
          <h3 className="display mt-2 text-4xl md:text-5xl">{p.q}</h3>
          <p className="mt-3 text-lg">{p.note}</p>
          <ul className="mt-8 grid gap-1">
            {days.map((d) => (
              <li key={d.date} className="grid gap-3 bg-chalk p-4 sm:grid-cols-[8rem_1fr] sm:items-center">
                <span className="font-bold">
                  {dayLabel(d.date)}
                  {pass > 0 && d.going.trim() && <span className="block text-[15px] font-medium text-lead">{d.going}</span>}
                  {pass > 1 && d.distraction.trim() && <span className="block text-[15px] font-medium text-lead">Distraction: {d.distraction}</span>}
                </span>
                {pass === 0 && <TextInput label={`What's going on, ${dayLabel(d.date)}`} isLabelHidden value={d.going} onChange={(v) => set((s) => setDay(s, d.date, { going: v }))} placeholder="What's happening that day" />}
                {pass === 1 && <TextInput label={`Distraction, ${dayLabel(d.date)}`} isLabelHidden value={d.distraction} onChange={(v) => set((s) => setDay(s, d.date, { distraction: v }))} placeholder="What will pull you away, if anything" />}
                {pass === 2 && (
                  <div role="radiogroup" aria-label={`Is ${dayLabel(d.date)} safe to work?`} className="grid grid-cols-2 gap-1">
                    {([true, false] as const).map((safe) => (
                      <button
                        key={String(safe)}
                        type="button"
                        role="radio"
                        aria-checked={d.safe === safe}
                        onClick={() => set((s) => setDay(s, d.date, { safe }))}
                        data-cursor={safe ? "Safe" : "Not safe"}
                        className={cn(
                          "step-tip p-3 text-left font-bold transition-[background-color,translate] duration-200 outline-none hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-graphite focus-visible:ring-inset",
                          d.safe === safe ? (safe ? "bg-pencil" : "bg-graphite text-paper") : "bg-paper hover:bg-steel",
                        )}
                      >
                        {safe ? "Safe" : "Not safe"}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </motion.div>
      </AnimatePresence>
      {!days.length && <p className="mt-6 text-lg font-semibold">There are no days left before it's due.</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        {last ? (
          <Button label="These are my days" variant="primary" size="lg" isDisabled={!canMap(state, today)} onClick={() => set((s) => ({ ...s, mapped: true }))} data-cursor="Go" />
        ) : (
          <Button label="Next question" variant="primary" size="lg" onClick={() => setPass(pass + 1)} data-cursor="Next" />
        )}
        {pass > 0 && <Button label="Back" variant="ghost" size="lg" onClick={() => setPass(pass - 1)} />}
      </div>
      {last && !canMap(state, today) && days.length > 0 && <p className="mt-3">Mark every day, with at least one safe.</p>}
    </div>
  )
}

const PLAN = [
  { q: "What could you finish on each safe day?", note: "One piece per day, in your words. Leave a day blank to keep it free." },
  { q: "What could go wrong? What would you do?", note: "Before you start, look at each piece and ask yourself both." },
  { q: "", note: "A pre-mortem: imagine the plan already failed, then work out why while there's still time to fix it." },
]

// The student plans their own pieces, then their own obstacles and answers to them, then a pre-mortem.
// Nothing here suggests a piece, an obstacle or a fix.
function Plan({ state, set }: Bench) {
  const today = isoDay(Date.now())
  const [pass, setPass] = useState(0)
  const safe = openDays(state, today).filter((d) => d.safe)
  const pieces = safe.filter((d) => d.piece.trim())
  const missed = state.days.filter((d) => d.result === "missed")
  const last = pass === PLAN.length - 1
  const ready = pass === 0 ? pieces.length > 0 : pass === 1 ? pieces.every((d) => d.risk.trim() && d.response.trim()) : canPlan(state, today)
  const p = PLAN[pass]

  return (
    <div>
      {missed.length > 0 && pass === 0 && (
        <div className="mb-10 bg-graphite p-5 text-paper">
          <p className="display text-3xl">Fix the plan.</p>
          <ul className="mt-3 grid gap-2">
            {missed.map((d) => (
              <li key={d.date}>
                <span className="font-bold">{dayLabel(d.date)}:</span> {d.piece} didn't happen.
                {d.risk && <span className="block text-steel">You expected: {d.risk}</span>}
                <span className="block text-steel">What got in the way: {d.blocker}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-steel">Move it to another safe day, make a piece smaller, change which days are safe, or plan for this obstacle next time.</p>
        </div>
      )}
      <AnimatePresence mode="wait">
        <motion.div key={pass} {...swap}>
          <p className="font-semibold text-lead">Question {pass + 1} of {PLAN.length}</p>
          <h3 className="display mt-2 text-4xl md:text-5xl">{last ? `Picture ${dayLabel(state.due)}. It isn't done.` : p.q}</h3>
          <p className="mt-3 text-lg">{p.note}</p>

          {pass === 0 && (
            <ul className="mt-8 grid gap-1">
              {safe.map((d) => (
                <li key={d.date} className="grid gap-3 bg-chalk p-4 sm:grid-cols-[8rem_1fr] sm:items-center">
                  <span className="font-bold">
                    {dayLabel(d.date)}
                    {d.going.trim() && <span className="block text-[15px] font-medium text-lead">{d.going}</span>}
                    {d.paused && d.result === null && <span className="block text-[15px] font-medium text-lead">Paused: {d.paused}</span>}
                  </span>
                  <TextInput label={`What you'll finish, ${dayLabel(d.date)}`} isLabelHidden value={d.piece} onChange={(v) => set((s) => setDay(s, d.date, { piece: v }))} placeholder="One piece, in your words" />
                </li>
              ))}
            </ul>
          )}
          {pass === 0 && !safe.length && <p className="mt-6 text-lg font-semibold">No safe days left. Change your days, or turn in what you have.</p>}

          {pass === 1 && (
            <ul className="mt-8 grid gap-1">
              {pieces.map((d) => (
                <li key={d.date} className="grid gap-3 bg-chalk p-4">
                  <p className="font-bold">
                    {dayLabel(d.date)}: {d.piece}
                    {d.distraction.trim() && <span className="block text-[15px] font-medium text-lead">You said: {d.distraction}</span>}
                  </p>
                  <TextInput label="What could go wrong?" value={d.risk} onChange={(v) => set((s) => setDay(s, d.date, { risk: v }))} placeholder="In your words" />
                  <TextInput label="What would you do?" value={d.response} onChange={(v) => set((s) => setDay(s, d.date, { response: v }))} placeholder="Your move, in your words" />
                </li>
              ))}
            </ul>
          )}

          {last && (
            <div className="mt-8 grid gap-5 bg-chalk p-5">
              <TextInput label="What went wrong?" value={state.premortem} onChange={(v) => set((s) => ({ ...s, premortem: v }))} placeholder="In your words" size="lg" />
              <TextInput label="What will you do now so it doesn't happen?" value={state.prevent} onChange={(v) => set((s) => ({ ...s, prevent: v }))} placeholder="Change a piece, a day, or how you'll handle it" size="lg" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 flex flex-wrap gap-3">
        {last ? (
          <Button label="This is my plan" variant="primary" size="lg" isDisabled={!ready} onClick={() => set((s) => ({ ...s, planned: true }))} data-cursor="Go" />
        ) : (
          <Button label="Next question" variant="primary" size="lg" isDisabled={!ready} onClick={() => setPass(pass + 1)} data-cursor="Next" />
        )}
        {pass > 0 ? <Button label="Back" variant="ghost" size="lg" onClick={() => setPass(pass - 1)} /> : <Button label="Change my days" variant="ghost" size="lg" onClick={() => set((s) => ({ ...s, mapped: false }))} />}
        {pass === 0 && !safe.length && <TurnIn set={set} />}
      </div>
      {!ready && (pass > 0 || safe.length > 0) && (
        <p className="mt-3">{pass === 0 ? "Write at least one piece." : pass === 1 ? "Answer both for every piece." : "Answer both before you test the plan."}</p>
      )}
    </div>
  )
}

// The question a pause asks. A piece can wait on a teacher, a friend or anything else
// that takes longer than a timer; the student says what, and it waits until they resume it.
export const WAITING = "What are you waiting for? Who do you need to ask, and what?"

// Asks why a piece can't be done yet, then pauses it. Used here, in the timer and in the check-in.
export function PauseForm({ onPause, onCancel, size }: { onPause: (why: string) => void; onCancel: () => void; size?: "lg" }) {
  const [why, setWhy] = useState("")
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (why.trim()) onPause(why)
  }
  return (
    <form onSubmit={submit} className="grid gap-3">
      <TextInput label={WAITING} value={why} onChange={setWhy} placeholder="In your words" size={size} hasAutoFocus isRequired />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" label="Pause this step" variant="primary" size={size} isDisabled={!why.trim()} data-cursor="Pause" />
        <Button label="Cancel" variant="ghost" size={size} onClick={onCancel} />
      </div>
    </form>
  )
}

// The plan under test: every planned day, and a check-in once its day comes.
// A piece that can't be done yet can be paused with a reason, and resumed later.
function Test({ state, set, ask }: Bench & { ask: (date: string) => void }) {
  const today = isoDay(Date.now())
  const plan = planDays(state)
  const { done, total } = progress(state)
  const [pausing, setPausing] = useState<string | null>(null)
  // The clock runs on the piece the student picks. It starts on today's, or the oldest one waiting,
  // but any open piece works: that is how you begin another step while one is paused.
  const open = openPieces(state)
  const waiting = pending(state, today)
  const [chosen, setChosen] = useState("")
  const pick = open.find((d) => d.date === chosen) ?? waiting.find((d) => d.date === today) ?? waiting[0] ?? open[0]
  const [minutes, setMinutes] = useState("10")
  const paused = plan.filter((d) => d.paused && d.result === null).length

  return (
    <div>
      <h3 className="display text-5xl md:text-6xl">{done ? "Holding up. Keep going." : "Now test it."}</h3>
      <p className="mt-3 text-lg">
        On each safe day, come back and say whether you got your piece done. {done} of {total} so far{paused ? `, ${paused} paused` : ""}.
      </p>
      <ul className="mt-8 grid gap-1">
        {plan.map((d) => {
          const openDay = d.result === null
          const due = openDay && !d.paused && d.date <= today
          return (
            <li
              key={d.date}
              className={cn(
                "step-tip grid gap-3 p-4 sm:grid-cols-[8rem_1fr_auto] sm:items-center",
                d.result === "done" ? "bg-pencil" : d.paused && openDay ? "bg-steel" : due ? "bg-paper outline-2 -outline-offset-2 outline-graphite" : "bg-chalk",
              )}
            >
              <span className="font-bold">{d.date === today ? "Today" : dayLabel(d.date)}</span>
              <span className={cn("text-lg font-semibold", d.result === "missed" && "text-lead line-through")}>
                {d.piece}
                {d.paused && openDay ? (
                  <span className="block text-[15px] font-medium text-graphite no-underline">Paused: {d.paused}</span>
                ) : (
                  d.risk && (
                    <span className="block text-[15px] font-medium text-lead no-underline">
                      If {d.risk}: {d.response}
                    </span>
                  )
                )}
              </span>
              <span className="flex flex-wrap items-center gap-2">
                {d.paused && openDay ? (
                  <Button label="Resume" variant="primary" onClick={() => set((s) => resume(s, d.date))} data-cursor="Resume" />
                ) : due ? (
                  <Button label="Check in" variant="primary" onClick={() => ask(d.date)} data-cursor="Check" />
                ) : (
                  <span className="font-semibold">{d.result === "done" ? "Done" : d.result === "missed" ? "Missed" : "Coming up"}</span>
                )}
                {openDay && !d.paused && pausing !== d.date && <Button label="Pause" variant="ghost" onClick={() => setPausing(d.date)} />}
              </span>
              {pausing === d.date && (
                <div className="sm:col-span-3">
                  <PauseForm onPause={(why) => (set((s) => pause(s, d.date, why)), setPausing(null))} onCancel={() => setPausing(null)} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {pick && (
        <div className="mt-10">
          <p className="font-semibold text-lead">Run the clock on</p>
          <div role="radiogroup" aria-label="Piece to work on" className="mt-3 grid gap-1 sm:grid-cols-2">
            {open.map((d) => (
              <button
                key={d.date}
                type="button"
                role="radio"
                aria-checked={pick.date === d.date}
                onClick={() => setChosen(d.date)}
                data-cursor="Pick"
                className={cn(
                  "step-tip p-4 text-left text-lg font-bold transition-[background-color,translate] duration-200 outline-none hover:-translate-y-0.5 focus-visible:ring-4 focus-visible:ring-graphite focus-visible:ring-inset",
                  pick.date === d.date ? "bg-pencil" : "bg-chalk hover:bg-steel",
                )}
              >
                {d.piece}
                <span className="block text-[15px] font-medium text-lead">{d.date === today ? "Today" : dayLabel(d.date)}</span>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <SegmentedControl value={minutes} onChange={setMinutes} label="Timer length" size="lg">
              {MINUTES.map((m) => (
                <SegmentedControlItem key={m} value={String(m)} label={`${m} min`} />
              ))}
            </SegmentedControl>
            <Button label="Start the clock" variant="primary" size="lg" onClick={() => set((s) => startTimer(s, pick.date, Number(minutes), Date.now()))} data-cursor="Start" />
          </div>
        </div>
      )}
      <p className="mt-6 text-lg">
        <span className="font-bold">What could sink it:</span> {state.premortem}
        <br />
        <span className="font-bold">So you'll:</span> {state.prevent}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <TurnIn set={set} />
        <Button label="Change my plan" variant="ghost" size="lg" onClick={() => set((s) => ({ ...s, planned: false }))} />
      </div>
    </div>
  )
}

function TurnIn({ set }: Pick<Bench, "set">) {
  return <Button label="I turned it in" variant="secondary" size="lg" onClick={() => set((s) => turnIn(s, Date.now()))} data-cursor="Done" />
}

function Done({ state, set }: Bench) {
  const onTime = state.turnedIn <= state.due
  const fixes = state.days.filter((d) => d.result === "missed").length
  const { done } = progress(state)
  return (
    <div>
      <h3 className="display text-6xl md:text-7xl">{onTime ? "Turned in on time." : "Turned in."}</h3>
      <p className="mt-6 max-w-xl text-xl text-pretty">
        You found your distracting days, planned {done} {done === 1 ? "piece" : "pieces"} on the safe ones, worked out what could go wrong before it did
        {fixes ? ` and fixed the plan when ${fixes === 1 ? "one day" : `${fixes} days`} went wrong` : ""}. You made the plan and you did the work.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button label="Not turned in yet" variant="secondary" size="lg" onClick={() => set((s) => ({ ...s, turnedIn: "" }))} />
        <ResetButton set={set} label="Start another project" />
      </div>
    </div>
  )
}

// Clearing the project cannot be undone, so it takes two presses.
export function ResetButton({ set, label }: { set: Bench["set"]; label: string }) {
  const [sure, setSure] = useState(false)
  return (
    <Button
      label={sure ? "Sure? This clears everything" : label}
      variant={sure ? "destructive" : "primary"}
      size="lg"
      onBlur={() => setSure(false)}
      onClick={() => (sure ? (set(initialState), setSure(false)) : setSure(true))}
    />
  )
}
