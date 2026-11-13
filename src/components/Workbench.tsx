import { useEffect, useRef, useState, type FormEvent } from "react"
import { AnimatePresence, Reorder, motion } from "motion/react"
import { ArrowRight, Check, GripVertical, Play, Plus, SkipForward, Undo2, X } from "lucide-react"
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl"
import { Step, Stepper } from "@astryxdesign/core/Stepper"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Magnetic, Tilt } from "@/components/spring"
import { World } from "@/components/World"
import { burst, gsap, useGSAP, MOTION_OK } from "@/lib/gsap"
import { cn } from "@/lib/utils"
import {
  MINUTES,
  QUESTIONS,
  addPiece,
  daysLeft,
  dueLabel,
  initialState,
  progress,
  removePiece,
  startTimer,
  step,
  type State,
} from "@/lib/state"

export type Bench = { state: State; set: (fn: (s: State) => State) => void }

const big = "h-14 rounded-full px-8 text-base font-bold"
const field = "h-16 rounded-2xl border-2 px-5 text-xl md:text-2xl [color-scheme:dark]"
const swap = { initial: { opacity: 0, y: 28 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -28 }, transition: { duration: 0.3 } }

export function Workbench({ state, set }: Bench) {
  const root = useRef<HTMLElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const current = step(state)
  const { done, percent } = progress(state)

  // The card tips up off the floor as the section scrolls in.
  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        gsap.from(".bench-rise", {
          rotationX: 26,
          scale: 0.84,
          y: 140,
          transformPerspective: 1400,
          transformOrigin: "50% 0%",
          ease: "none",
          scrollTrigger: { trigger: root.current, start: "top bottom", end: "top 20%", scrub: 0.5 },
        })
      })
    },
    { scope: root },
  )

  // Paper flies each time a piece gets finished.
  const before = useRef(done)
  useEffect(() => {
    if (done > before.current && card.current) burst(card.current)
    before.current = done
  }, [done])

  // The timer overlay sits on top of the pick screen.
  const view = current === "focus" ? "pick" : current
  return (
    <section ref={root} id="bench" data-tone="dark" className="sheet px-5 py-28 md:px-10 md:py-40">
      <World kind="bench" power={percent / 100} />
      <h2 className="rise vel display mx-auto mb-10 max-w-5xl text-[11vw] md:text-[6.2vw]">Your project.</h2>
      <div className="bench-rise mx-auto max-w-5xl">
        <div ref={card} className="relative rounded-[2rem] border-2 border-white/25 bg-ink/95 p-6 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.8)] md:p-12">
          <Stepper activeStep={["setup", "breakdown", "pick", "done"].indexOf(view)} label="Your steps">
            <Step step={0} label="Name it" />
            <Step step={1} label="Break it down" />
            <Step step={2} label="Pick and time" />
            <Step step={3} label="Done" />
          </Stepper>
          <div className="mt-10 min-h-[26rem]">
            <AnimatePresence mode="wait">
              <motion.div key={view} {...swap}>
                {view === "setup" && <Setup state={state} set={set} />}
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

const ASKS = [
  { key: "project", q: "What's the project?", hint: "History essay, science fair, portfolio..." },
  { key: "due", q: "When is it due?", hint: "" },
  { key: "deliverable", q: "What do you need to turn in?", hint: "A 5 page essay, a poster, a working demo..." },
] as const

// Three short questions, one at a time. Enter moves on.
function Setup({ state, set }: Bench) {
  const [draft, setDraft] = useState({ project: state.project, due: state.due, deliverable: state.deliverable })
  const [i, setI] = useState(0)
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
      <p className="mb-4 text-sm font-semibold tracking-widest text-flame uppercase">Question {i + 1} of {ASKS.length}</p>
      <AnimatePresence mode="wait">
        <motion.div key={ask.key} {...swap} className="grid gap-6">
          <Label htmlFor="ask" className="display block text-5xl leading-[0.9] font-[850] md:text-7xl">{ask.q}</Label>
          <Input
            id="ask"
            // Not on the first question: focusing it on page load would yank the scroll down here.
            autoFocus={i > 0}
            required
            type={ask.key === "due" ? "date" : "text"}
            maxLength={120}
            placeholder={ask.hint}
            value={value}
            onChange={(e) => setDraft({ ...draft, [ask.key]: e.target.value })}
            className={field}
          />
          {ask.key === "due" && draft.due && (
            <p className="text-lg text-muted-foreground">
              {daysLeft(draft.due, Date.now()) < 0 ? "That date has passed. Still worth starting." : `That is ${dueLabel(draft.due, Date.now())}.`}
            </p>
          )}
        </motion.div>
      </AnimatePresence>
      <div className="mt-8 flex flex-wrap gap-3">
        <Magnetic>
          <Button type="submit" className={big} data-cursor="Next">
            {i < ASKS.length - 1 ? "Next" : "Start breaking it down"} <ArrowRight />
          </Button>
        </Magnetic>
        {i > 0 && (
          <Button type="button" variant="ghost" className={big} onClick={() => setI(i - 1)}>
            <Undo2 /> Back
          </Button>
        )}
      </div>
    </form>
  )
}

function Summary({ state }: { state: State }) {
  return (
    <p className="mb-8 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold tracking-wide uppercase">
      <span className="rounded-full bg-flame px-3 py-1 text-ink">{state.project}</span>
      <span className="rounded-full bg-cobalt px-3 py-1 text-white">{dueLabel(state.due, Date.now())}</span>
      <span className="text-muted-foreground normal-case">Turn in: {state.deliverable}</span>
    </p>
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
      <Summary state={state} />
      <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <AnimatePresence mode="wait">
            <motion.h3 key={q} {...swap} className="display min-h-[2.7em] text-4xl leading-[0.92] md:text-6xl">
              {QUESTIONS[q]}
            </motion.h3>
          </AnimatePresence>
          <form onSubmit={add} className="mt-6 flex gap-3">
            <Label htmlFor="piece" className="sr-only">Your answer, as one piece of the project</Label>
            <Input id="piece" maxLength={140} placeholder="Write one piece, in your words" value={text} onChange={(e) => setText(e.target.value)} className={field} />
            <Button type="submit" className="size-16 shrink-0 rounded-2xl" aria-label="Add this piece" data-cursor="Add">
              <Plus className="size-6" />
            </Button>
          </form>
          <p aria-live="polite" className="mt-3 min-h-6 font-medium text-flame">
            {text.trim().length > 60 && "That sounds big. Could you cut it in half?"}
          </p>
          <Button variant="outline" className="mt-4 h-12 rounded-full border-foreground/40 bg-transparent px-6 font-semibold" onClick={() => setQ((q + 1) % QUESTIONS.length)}>
            Ask me another <SkipForward />
          </Button>
        </div>

        <div>
          <h4 className="mb-3 text-sm font-semibold tracking-widest text-muted-foreground uppercase">
            Your pieces ({state.pieces.length})
          </h4>
          {state.pieces.length === 0 && (
            <p className="rounded-2xl border-2 border-dashed border-foreground/25 p-6 text-muted-foreground">
              Nothing yet. Answer the question with something you could actually do.
            </p>
          )}
          <Reorder.Group axis="y" values={state.pieces} onReorder={(pieces) => set((s) => ({ ...s, pieces }))} className="grid gap-2">
            <AnimatePresence initial={false}>
              {state.pieces.map((p) => (
                <Reorder.Item
                  key={p.id}
                  value={p}
                  initial={{ opacity: 0, x: -40, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.9 }}
                  whileDrag={{ scale: 1.04, rotate: -1.5 }}
                  data-cursor="Drag"
                  className="flex items-center gap-3 rounded-2xl bg-secondary p-3 pl-2 font-medium select-none"
                >
                  {p.done ? <Check className="size-5 shrink-0 text-flame" /> : <GripVertical className="size-5 shrink-0 text-muted-foreground" />}
                  <span className={cn("grow", p.done && "text-muted-foreground line-through")}>{p.text}</span>
                  <Button variant="ghost" size="icon" aria-label={`Remove: ${p.text}`} data-cursor="" onClick={() => set((s) => removePiece(s, p.id))}>
                    <X />
                  </Button>
                </Reorder.Item>
              ))}
            </AnimatePresence>
          </Reorder.Group>
        </div>
      </div>

      <div className="mt-10">
        <Magnetic>
          <Button className={big} disabled={open === 0} onClick={() => set((s) => ({ ...s, planned: true }))} data-cursor="Go">
            I'm ready to pick one <ArrowRight />
          </Button>
        </Magnetic>
      </div>
    </div>
  )
}

function Pick({ state, set }: Bench) {
  const open = state.pieces.filter((p) => !p.done)
  const { done, total, percent } = progress(state)
  const [chosen, setChosen] = useState("")
  const [minutes, setMinutes] = useState("10")
  const pick = open.some((p) => p.id === chosen) ? chosen : ""

  return (
    <div>
      <Summary state={state} />
      <h3 className="display text-5xl leading-[0.9] md:text-7xl">{done ? "Done. Pick the next one." : "Pick one. Just one."}</h3>
      <p className="mt-3 text-lg text-muted-foreground">{done} of {total} finished ({percent}%).</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {open.map((p, i) => (
          <Tilt key={p.id}>
            <button
              type="button"
              aria-pressed={pick === p.id}
              onClick={() => setChosen(p.id)}
              data-cursor="Pick"
              className={cn(
                "glare flex h-full min-h-28 w-full flex-col justify-between gap-4 rounded-2xl border-2 p-5 text-left text-xl font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/60",
                pick === p.id ? "border-flame bg-flame text-ink" : "border-foreground/25 bg-secondary hover:border-foreground",
              )}
            >
              <span className="text-sm font-bold tracking-widest uppercase opacity-70">Piece {i + 1}</span>
              {p.text}
            </button>
          </Tilt>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-4">
        <SegmentedControl value={minutes} onChange={setMinutes} label="Timer length" size="lg">
          {MINUTES.map((m) => (
            <SegmentedControlItem key={m} value={String(m)} label={`${m} min`} />
          ))}
        </SegmentedControl>
        <Magnetic>
          <Button className={big} disabled={!pick} onClick={() => set((s) => startTimer(s, pick, Number(minutes), Date.now()))} data-cursor="Start">
            Start the clock <Play />
          </Button>
        </Magnetic>
        <Button variant="ghost" className="h-14 rounded-full px-6 font-semibold" onClick={() => set((s) => ({ ...s, planned: false }))}>
          <Undo2 /> Change my pieces
        </Button>
      </div>
      {!pick && <p className="mt-3 text-muted-foreground">Choose a piece to start the clock.</p>}

      {done > 0 && (
        <ul className="mt-8 grid gap-1 text-muted-foreground">
          {state.pieces.filter((p) => p.done).map((p) => (
            <li key={p.id} className="flex items-center gap-2 line-through">
              <Check className="size-4 text-flame" /> {p.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Done({ state, set }: Bench) {
  const days = daysLeft(state.due, Date.now())
  return (
    <div>
      <p className="mb-4 text-sm font-semibold tracking-widest text-flame uppercase">{state.project}</p>
      <h3 className="display text-6xl md:text-8xl">
        Every piece. <span className="text-flame">Done.</span>
      </h3>
      <p className="mt-6 max-w-xl text-xl text-pretty">
        You finished all {state.pieces.length} {state.pieces.length === 1 ? "piece" : "pieces"} you wrote
        {days > 0 ? `, with ${days} ${days === 1 ? "day" : "days"} to spare.` : days === 0 ? ", on the due day." : "."} You made the plan and you did the work.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button variant="outline" className={cn(big, "border-foreground/40 bg-transparent")} onClick={() => set((s) => ({ ...s, planned: false }))}>
          <Plus /> There's more to do
        </Button>
        <ResetButton set={set} label="Start another project" className={big} />
      </div>
    </div>
  )
}

// Clearing the project cannot be undone, so it takes two presses.
export function ResetButton({ set, label, className }: { set: Bench["set"]; label: string; className?: string }) {
  const [sure, setSure] = useState(false)
  return (
    <Button
      variant={sure ? "destructive" : "default"}
      className={className}
      onBlur={() => setSure(false)}
      onClick={() => (sure ? (set(initialState), setSure(false)) : setSure(true))}
    >
      {sure ? "Sure? This clears everything" : label}
    </Button>
  )
}
