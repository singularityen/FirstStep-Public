// No imports here: `node --test` runs this file directly.

export const STORAGE_KEY = "firststep.app.v4"

// Timer lengths, in minutes, for working on a planned day's piece.
export const MINUTES = [5, 10, 15]

// One day between now and the due date. The student fills in every field; the app only asks.
export type Day = {
  date: string // yyyy-mm-dd
  going: string // what is happening that day
  distraction: string // what will probably pull them away, "" if nothing
  safe: boolean | null // the student's call, null until they make it
  piece: string // what they will finish that day (safe days only)
  risk: string // what could go wrong with that piece, in their words
  response: string // what they would do if it does
  result: "done" | "missed" | null // the check-in answer
  blocker: string // what got in the way, when missed
  again: string // after stopping on the clock: picturing the next try, what pulls them away again
  againDo: string // and what they will do about it
  paused: string // why the student can't do this piece yet, "" when it isn't paused
}

export type State = {
  project: string
  due: string // yyyy-mm-dd, as <input type="date"> gives it
  days: Day[]
  premortem: string // pre-mortem: picture the due date with it not done, what went wrong?
  prevent: string // what they will do now so that does not happen
  mapped: boolean // the student finished marking their days
  planned: boolean // the student chose their plan and is testing it
  turnedIn: string // yyyy-mm-dd the project was turned in, "" until then
  timer: Timer | null // the clock running on one planned day's piece
}
// The end time is stored, so a reload or a sleeping tab cannot lose or stretch the countdown.
export type Timer = { date: string; minutes: number; endsAt: number }
export type Step = "setup" | "days" | "plan" | "test" | "done"

export const initialState = (): State => ({ project: "", due: "", days: [], premortem: "", prevent: "", mapped: false, planned: false, turnedIn: "", timer: null })

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)
const pad = (n: number) => String(n).padStart(2, "0")
const parse = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d)
}
const fmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

// Today in local time, as yyyy-mm-dd.
export const isoDay = (now: number) => fmt(new Date(now))

// The days to plan: today up to the day before it is due. Due today leaves only today.
export function workDays(due: string, now: number): string[] {
  if (!isDate(due)) return []
  const n = daysLeft(due, now)
  if (n < 0) return []
  const today = new Date(now)
  return Array.from({ length: Math.max(n, 1) }, (_, i) => fmt(new Date(today.getFullYear(), today.getMonth(), today.getDate() + i)))
}

const blank = (date: string): Day => ({ date, going: "", distraction: "", safe: null, piece: "", risk: "", response: "", result: null, blocker: "", again: "", againDo: "", paused: "" })

export function begin(s: State, project: string, due: string, now: number): State {
  const p = project.trim()
  if (!p || !isDate(due)) return s
  return { ...initialState(), project: p, due, days: workDays(due, now).map(blank) }
}

export function step(s: State): Step {
  if (!s.project || !isDate(s.due)) return "setup"
  if (s.turnedIn) return "done"
  if (s.planned) return "test"
  if (s.mapped) return "plan"
  return "days"
}

export function setDay(s: State, date: string, patch: Partial<Pick<Day, "going" | "distraction" | "safe" | "piece" | "risk" | "response">>): State {
  return { ...s, days: s.days.map((d) => (d.date === date ? { ...d, ...patch } : d)) }
}

// Days the student can still change: today or later, not already checked in.
export const openDays = (s: State, today: string) => s.days.filter((d) => d.date >= today && d.result === null)

// One safe day is enough to go on: the student marks the safe ones and the rest count as not safe.
export const canMap = (s: State, today: string): boolean => openDays(s, today).some((d) => d.safe)

// Finish marking days: every open day left unmarked becomes not safe.
export function mapDays(s: State, today: string): State {
  if (!canMap(s, today)) return s
  return { ...s, mapped: true, days: s.days.map((d) => (d.date >= today && d.result === null && d.safe === null ? { ...d, safe: false } : d)) }
}

// Before the plan is tested, every piece has an obstacle and an answer to it, and the pre-mortem is done.
export function canPlan(s: State, today: string): boolean {
  const pieces = openDays(s, today).filter((d) => d.safe && d.piece.trim())
  return pieces.length > 0 && pieces.every((d) => d.risk.trim() && d.response.trim()) && !!s.premortem.trim() && !!s.prevent.trim()
}

// The plan: safe days with a piece on them.
export const planDays = (s: State) => s.days.filter((d) => d.safe && d.piece.trim())

// Planned days that have come and are still waiting for an answer, oldest first.
export const pending = (s: State, today: string) => planDays(s).filter((d) => d.date <= today && d.result === null && !d.paused)

// Pieces the student can work on now: planned, not checked in, not paused. Working ahead is fine.
export const openPieces = (s: State) => planDays(s).filter((d) => d.result === null && !d.paused)

// Some pieces can't be done yet (waiting on information, a part, a person). The student
// pauses one and says why. A paused piece is not asked about until they resume it.
export function pause(s: State, date: string, why: string): State {
  const w = why.trim()
  if (!w || !planDays(s).some((d) => d.date === date && d.result === null)) return s
  return { ...s, days: s.days.map((d) => (d.date === date ? { ...d, paused: w } : d)), timer: s.timer?.date === date ? null : s.timer }
}

export const resume = (s: State, date: string): State => ({ ...s, days: s.days.map((d) => (d.date === date ? { ...d, paused: "" } : d)) })

// A miss sends the student back to fix the plan.
export function checkIn(s: State, date: string, done: boolean, blocker = ""): State {
  if (!done && !blocker.trim()) return s
  const days = s.days.map((d) => (d.date === date ? { ...d, result: done ? ("done" as const) : ("missed" as const), blocker: done ? "" : blocker.trim() } : d))
  return { ...s, days, planned: done ? s.planned : false, timer: s.timer?.date === date ? null : s.timer }
}

// Stopping on the clock after a distraction: the day is a miss, and the student runs a
// pre-mortem on that piece before going to fix the plan.
export function stopDistracted(s: State, date: string, pulled: string, again: string, againDo: string): State {
  if (!again.trim() || !againDo.trim()) return s
  const missed = checkIn(s, date, false, pulled)
  if (missed === s) return s
  return { ...missed, days: missed.days.map((d) => (d.date === date ? { ...d, again: again.trim(), againDo: againDo.trim() } : d)) }
}

export const turnIn = (s: State, now: number): State => ({ ...s, turnedIn: isoDay(now), timer: null })

// The clock runs on any open piece, so the student can begin another step when one is paused.
const canTime = (s: State, date: string) => openPieces(s).some((d) => d.date === date)

export function startTimer(s: State, date: string, minutes: number, now: number): State {
  if (!canTime(s, date)) return s
  return { ...s, timer: { date, minutes, endsAt: now + minutes * 60_000 } }
}

// Extra time counts from now when the clock already ran out.
export function addMinutes(s: State, minutes: number, now: number): State {
  if (!s.timer) return s
  const endsAt = Math.max(s.timer.endsAt, now) + minutes * 60_000
  return { ...s, timer: { ...s.timer, minutes: s.timer.minutes + minutes, endsAt } }
}

// Finishing the piece on the clock is that day's check-in: done.
export function finishPiece(s: State): State {
  if (!s.timer) return s
  return { ...checkIn(s, s.timer.date, true), timer: null }
}

export const stopTimer = (s: State): State => ({ ...s, timer: null })

// The student writes a smaller version of the day's piece and runs the clock on that.
export function shrinkPiece(s: State, text: string, minutes: number, now: number): State {
  const t = text.trim()
  if (!s.timer || !t) return s
  const date = s.timer.date
  return { ...setDay(s, date, { piece: t }), timer: { date, minutes, endsAt: now + minutes * 60_000 } }
}

export const remainingMs = (t: Timer, now: number) => Math.max(0, t.endsAt - now)

export function clock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

// Whole days from today to the due date, in local time. Negative means overdue.
export function daysLeft(due: string, now: number): number {
  if (!isDate(due)) return 0
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  return Math.round((parse(due).getTime() - today.getTime()) / 86_400_000)
}

export function dueLabel(due: string, now: number): string {
  const n = daysLeft(due, now)
  if (n === 0) return "due today"
  if (n === 1) return "due tomorrow"
  return n > 0 ? `${n} days left` : `${-n} ${n === -1 ? "day" : "days"} overdue`
}

// "Tue 24 Nov" style label for a yyyy-mm-dd day.
export const dayLabel = (iso: string) => parse(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })

export function progress(s: State): { done: number; total: number; percent: number } {
  const plan = planDays(s)
  const total = plan.length
  const done = plan.filter((d) => d.result === "done").length
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0 }
}

// Storage is a trust boundary: anything could be in there, so every field is checked.
type StorageLike = Pick<Storage, "getItem" | "setItem">

export function load(storage: StorageLike | undefined): State {
  const base = initialState()
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return base
    const v = JSON.parse(raw) as Record<string, unknown> | null
    if (!v || typeof v !== "object") return base
    const str = (x: unknown) => (typeof x === "string" ? x : "")
    const days = (Array.isArray(v.days) ? v.days : [])
      .filter((d): d is Record<string, unknown> => !!d && typeof d === "object" && isDate(str(d.date)))
      .map(
        (d): Day => ({
          date: str(d.date),
          going: str(d.going),
          distraction: str(d.distraction),
          safe: typeof d.safe === "boolean" ? d.safe : null,
          piece: str(d.piece),
          risk: str(d.risk),
          response: str(d.response),
          result: d.result === "done" || d.result === "missed" ? d.result : null,
          blocker: str(d.blocker),
          again: str(d.again),
          againDo: str(d.againDo),
          paused: str(d.paused),
        }),
      )
    const project = str(v.project)
    const due = isDate(str(v.due)) ? str(v.due) : ""
    if (!project || !due) return base
    const planned = v.planned === true && v.mapped === true
    const t = v.timer as Record<string, unknown> | null
    const timer =
      planned &&
      t &&
      typeof t === "object" &&
      typeof t.minutes === "number" &&
      typeof t.endsAt === "number" &&
      days.some((d) => d.date === t.date && d.safe && d.piece.trim() && d.result === null && !d.paused)
        ? { date: str(t.date), minutes: t.minutes, endsAt: t.endsAt }
        : null
    return {
      project,
      due,
      days,
      premortem: str(v.premortem),
      prevent: str(v.prevent),
      mapped: v.mapped === true,
      planned,
      turnedIn: isDate(str(v.turnedIn)) ? str(v.turnedIn) : "",
      timer,
    }
  } catch {
    return base
  }
}

export function save(storage: StorageLike | undefined, s: State): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
