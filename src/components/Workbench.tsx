import { useEffect, useRef, useState, type ComponentProps, type FormEvent } from "react"
import { AnimatePresence, LayoutGroup, Reorder, motion } from "motion/react"
import { GripVertical, X } from "lucide-react"
import { Button } from "@astryxdesign/core/Button"
import { DateInput } from "@astryxdesign/core/DateInput"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { TextInput } from "@astryxdesign/core/TextInput"
import { World } from "@/components/World"
import { burst, gsap, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"
import { MINUTES, QUESTIONS, addPiece, daysLeft, dueLabel, initialState, progress, removePiece, startTimer, step, type State } from "@/lib/state"

export type Bench = { state: State; set: (fn: (s: State) => State) => void }
type Iso = NonNullable<ComponentProps<typeof DateInput>["value"]>

const swap = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -24 }, transition: { duration: 0.28, ease: [0.2, 0.8, 0.2, 1] } } as const

export function Workbench({ state, set }: Bench) {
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

  // Squares of paper fly off the staircase each time a piece gets finished.
  const before = useRef(done)
  useEffect(() => {
    if (done > before.current && climb.current) burst(climb.current)
    before.current = done
  }, [done])

  // The timer overlay sits on top of the pick screen.
  const view = current === "focus" ? "pick" : current
  return (
    <section ref={root} id="bench" data-tone="light" className="relative isolate overflow-clip px-5 py-28 text-graphite md:px-10 md:py-40">
      <World kind="ruled" />
      <div className="grid gap-6 md:grid-cols-12 md:items-end">
        <h2 className="rise display text-[clamp(2.5rem,1rem+4.4vw,5.5rem)] md:col-span-7">Your project, step by step.</h2>
        <p className="bench-in text-lg leading-relaxed md:col-span-4 md:col-start-9 md:text-xl">Every piece you write becomes a step. Finish one and you stand on it. It all stays in this browser.</p>
      </div>

      <div className="mt-14 grid gap-10 md:mt-20 lg:grid-cols-2 lg:gap-16">
        <div ref={climb} className="bench-in relative min-w-0">
          <Climb state={state} />
        </div>
        <div className="bench-in flex min-w-0 flex-col">
          <Stepper activeStep={["setup", "breakdown", "pick", "done"].indexOf(view)} label="Your steps">
            <Step step={0} label="Name it" />
            <Step step={1} label="Break it down" />
            <Step step={2} label="Pick and time" />
            <Step step={3} label="Done" />
          </Stepper>
          <div className="mt-10 grow">
            <AnimatePresence mode="wait">
              <motion.div key={view} {...swap}>
                {/* Keyed so answers given in the hero restart it at the first open question. */}
                {view === "setup" && <Setup key={state.project + state.due} state={state} set={set} />}
                {view === "breakdown" && <Breakdown state={state} set={set} />}
                {view === "pick" && <Pick state={state} set={set} />}
                {view === "done" && <Done state={state} set={set} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}

// The pieces drawn as a staircase toward the due date. Finished steps are yellow and
// the yellow square stands on the highest one. Pointing at a step shows its piece.
function Climb({ state }: { state: State }) {
  const [hover, setHover] = useState<string | null>(null)
  const pieces = state.pieces
  const n = Math.max(pieces.length, 5)
  const top = pieces.reduce((at, p, i) => (p.done ? i : at), -1)
  const shown = pieces.find((p) => p.id === hover)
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
              const p = pieces[i]
              return (
                <motion.div
                  key={p?.id ?? `empty-${i}`}
                  layout
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ type: "spring", stiffness: 220, damping: 24, delay: i * 0.03 }}
                  onPointerEnter={() => p && setHover(p.id)}
                  aria-label={p ? `Step ${i + 1}: ${p.text}${p.done ? ", done" : ""}` : undefined}
                  role={p ? "img" : undefined}
                  className={cn("relative flex-1 origin-bottom", !p ? "bg-slate" : p.done ? "bg-pencil" : "bg-paper", p && hover === p.id && "outline-4 outline-pencil")}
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
        {shown ? shown.text : pieces.length ? `${progress(state).done} of ${pieces.length} steps climbed.` : "No steps yet. Your first piece will be the first one."}
      </figcaption>
    </figure>
  )
}

const ASKS = [
  { key: "project", q: "What's the project?", hint: "History essay, science fair, portfolio" },
  { key: "due", q: "When is it due?", hint: "" },
  { key: "deliverable", q: "What do you hand in?", hint: "A 5 page essay, a poster, a working demo" },
] as const

// Three short questions, one at a time, starting at the first one not answered yet.
function Setup({ state, set }: Bench) {
  const [draft, setDraft] = useState({ project: state.project, due: state.due, deliverable: state.deliverable })
  const [i, setI] = useState(() => Math.max(0, ASKS.findIndex((a) => !draft[a.key])))
  const ask = ASKS[i]
  const value = draft[ask.key]

  const next = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    if (i < ASKS.length - 1) setI(i + 1)
    else set((s) => ({ ...s, project: draft.project.trim(), due: draft.due, deliverable: draft.deliverable.trim() }))
  }

  return (
    <form onSubmit={next}>
      <AnimatePresence mode="wait">
        <motion.div key={ask.key} {...swap} className="grid gap-6">
          <h3 className="display text-5xl md:text-6xl">{ask.q}</h3>
          {ask.key === "due" ? (
            <DateInput label={ask.q} isLabelHidden value={(draft.due || undefined) as Iso | undefined} onChange={(v) => setDraft({ ...draft, due: v ?? "" })} format="date_weekday" size="lg" isRequired />
          ) : (
            <TextInput label={ask.q} isLabelHidden hasAutoFocus={i > 0} value={value} onChange={(v) => setDraft({ ...draft, [ask.key]: v })} placeholder={ask.hint} size="lg" isRequired />
          )}
          {ask.key === "due" && draft.due && (
            <p className="text-lg">{daysLeft(draft.due, Date.now()) < 0 ? "That date has passed. Still worth starting." : `That is ${dueLabel(draft.due, Date.now())}.`}</p>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button type="submit" label={i < ASKS.length - 1 ? "Next" : "Start breaking it down"} variant="primary" size="lg" isDisabled={!value.trim()} data-cursor="Next" />
        {i > 0 && <Button label="Back" variant="ghost" size="lg" onClick={() => setI(i - 1)} />}
      </div>
    </form>
  )
}

// The app asks, the student writes. Nothing here suggests a piece.
function Breakdown({ state, set }: Bench) {
  const [q, setQ] = useState(0)
  const [text, setText] = useState("")
  const open = state.pieces.filter((p) => !p.done).length

  const add = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    set((s) => addPiece(s, text))
    setText("")
  }

  return (
    <div>
      <AnimatePresence mode="wait">
        <motion.h3 key={q} {...swap} className="display min-h-[2em] text-4xl md:text-5xl">
          {QUESTIONS[q]}
        </motion.h3>
      </AnimatePresence>
      <form onSubmit={add} className="mt-6 flex items-end gap-3">
        <div className="grow">
          <TextInput label="Your answer, as one piece of the project" isLabelHidden value={text} onChange={setText} placeholder="Write one piece, in your words" size="lg" />
        </div>
        <Button type="submit" label="Add" variant="primary" size="lg" data-cursor="Add" />
      </form>
      <p aria-live="polite" className="mt-3 min-h-6 font-semibold">
        {text.trim().length > 60 && "That sounds big. Could you cut it in half?"}
      </p>
      <Button label="Ask me another" variant="secondary" onClick={() => setQ((q + 1) % QUESTIONS.length)} />

      <Reorder.Group axis="y" values={state.pieces} onReorder={(pieces) => set((s) => ({ ...s, pieces }))} className="mt-8 grid gap-1">
        <AnimatePresence initial={false}>
          {state.pieces.map((p) => (
            <Reorder.Item
              key={p.id}
              value={p}
              initial={{ opacity: 0, x: -32 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 32 }}
              whileDrag={{ scale: 1.03 }}
              data-cursor="Drag"
              className="flex items-center gap-3 bg-chalk p-3 pl-2 font-semibold select-none"
            >
              <GripVertical className="size-5 shrink-0 text-lead" />
              <span className={cn("grow", p.done && "text-lead line-through")}>{p.text}</span>
              <button type="button" aria-label={`Remove: ${p.text}`} onClick={() => set((s) => removePiece(s, p.id))} className="grid size-9 place-items-center hover:bg-steel focus-visible:outline-2 focus-visible:outline-graphite">
                <X className="size-4" />
              </button>
            </Reorder.Item>
          ))}
        </AnimatePresence>
      </Reorder.Group>

      <div className="mt-8">
        <Button label="I'm ready to pick one" variant="primary" size="lg" isDisabled={open === 0} onClick={() => set((s) => ({ ...s, planned: true }))} data-cursor="Go" />
      </div>
    </div>
  )
}

function Pick({ state, set }: Bench) {
  const open = state.pieces.filter((p) => !p.done)
  const { done, total } = progress(state)
  const [chosen, setChosen] = useState("")
  const [minutes, setMinutes] = useState("10")
  const pick = open.some((p) => p.id === chosen) ? chosen : ""

  return (
    <div>
      <h3 className="display text-5xl md:text-6xl">{done ? "Good. Pick the next one." : "Pick one. Just one."}</h3>
      <p className="mt-3 text-lg">{done} of {total} finished.</p>
      <div role="radiogroup" aria-label="Pieces" className="mt-8 grid gap-1 sm:grid-cols-2">
        {open.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={pick === p.id}
            onClick={() => setChosen(p.id)}
            data-cursor="Pick"
            className={cn(
              "step-tip min-h-24 p-5 text-left text-xl font-bold transition-[background-color,transform] duration-200 outline-none hover:-translate-y-1 focus-visible:ring-4 focus-visible:ring-graphite focus-visible:ring-inset",
              pick === p.id ? "bg-pencil" : "bg-chalk hover:bg-steel",
            )}
          >
            {p.text}
          </button>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <SegmentedControl value={minutes} onChange={setMinutes} label="Timer length" size="lg">
          {MINUTES.map((m) => (
            <SegmentedControlItem key={m} value={String(m)} label={`${m} min`} />
          ))}
        </SegmentedControl>
        <Button label="Start the clock" variant="primary" size="lg" isDisabled={!pick} onClick={() => set((s) => startTimer(s, pick, Number(minutes), Date.now()))} data-cursor="Start" />
        <Button label="Change my pieces" variant="ghost" size="lg" onClick={() => set((s) => ({ ...s, planned: false }))} />
      </div>
      {!pick && <p className="mt-3">Choose a piece to start the clock.</p>}
    </div>
  )
}

function Done({ state, set }: Bench) {
  const days = daysLeft(state.due, Date.now())
  return (
    <div>
      <h3 className="display text-6xl md:text-7xl">Every piece, done.</h3>
      <p className="mt-6 max-w-xl text-xl text-pretty">
        You finished all {state.pieces.length} {state.pieces.length === 1 ? "piece" : "pieces"} you wrote
        {days > 0 ? `, with ${days} ${days === 1 ? "day" : "days"} to spare.` : days === 0 ? ", on the due day." : "."} You made the plan and you did the work.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button label="There's more to do" variant="secondary" size="lg" onClick={() => set((s) => ({ ...s, planned: false }))} />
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
