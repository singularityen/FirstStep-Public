// No imports here: `node --test` runs this file directly.

export const STORAGE_KEY = "firststep.app.v1"

// The app only asks. The student writes every piece.
export const QUESTIONS = [
  "What's the smallest piece you can do in 10 minutes?",
  "What could you finish today?",
  "What has to happen first?",
  "What part are you avoiding?",
  "What do you already know how to do?",
  "What would make tomorrow easier?",
]

export const MINUTES = [5, 10, 15]

export type Piece = { id: string; text: string; done: boolean }
export type Timer = { pieceId: string; minutes: number; endsAt: number }
export type State = {
  project: string
  due: string // yyyy-mm-dd, as <input type="date"> gives it
  deliverable: string
  pieces: Piece[]
  planned: boolean // the student said the list is ready to pick from
  timer: Timer | null
}
export type Step = "setup" | "breakdown" | "pick" | "focus" | "done"

export const initialState = (): State => ({
  project: "",
  due: "",
  deliverable: "",
  pieces: [],
  planned: false,
  timer: null,
})

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s)

export function step(s: State): Step {
  if (!s.project || !isDate(s.due) || !s.deliverable) return "setup"
  if (s.timer) return "focus"
  if (s.pieces.length > 0 && s.pieces.every((p) => p.done)) return "done"
  if (s.planned && s.pieces.length > 0) return "pick"
  return "breakdown"
}

const piece = (text: string): Piece => ({ id: crypto.randomUUID(), text, done: false })

export function addPiece(s: State, text: string): State {
  const t = text.trim()
  return t ? { ...s, pieces: [...s.pieces, piece(t)] } : s
}

export function removePiece(s: State, id: string): State {
  const pieces = s.pieces.filter((p) => p.id !== id)
  return {
    ...s,
    pieces,
    planned: s.planned && pieces.length > 0,
    timer: s.timer?.pieceId === id ? null : s.timer,
  }
}

export function startTimer(s: State, pieceId: string, minutes: number, now: number): State {
  if (!s.pieces.some((p) => p.id === pieceId && !p.done)) return s
  return { ...s, timer: { pieceId, minutes, endsAt: now + minutes * 60_000 } }
}

// Extra time counts from now when the clock already ran out.
export function addMinutes(s: State, minutes: number, now: number): State {
  if (!s.timer) return s
  const endsAt = Math.max(s.timer.endsAt, now) + minutes * 60_000
  return { ...s, timer: { ...s.timer, minutes: s.timer.minutes + minutes, endsAt } }
}

export function finishPiece(s: State): State {
  if (!s.timer) return s
  const id = s.timer.pieceId
  return { ...s, timer: null, pieces: s.pieces.map((p) => (p.id === id ? { ...p, done: true } : p)) }
}

export const stopTimer = (s: State): State => ({ ...s, timer: null })

// The student writes a smaller version. It goes in front of the original, which stays for later.
export function shrinkPiece(s: State, text: string, minutes: number, now: number): State {
  const t = text.trim()
  if (!s.timer || !t) return s
  const small = piece(t)
  const i = s.pieces.findIndex((p) => p.id === s.timer!.pieceId)
  const pieces = [...s.pieces.slice(0, i), small, ...s.pieces.slice(i)]
  return { ...s, pieces, timer: { pieceId: small.id, minutes, endsAt: now + minutes * 60_000 } }
}

export const remainingMs = (t: Timer, now: number) => Math.max(0, t.endsAt - now)

export function clock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`
}

// Whole days from today to the due date, in local time. Negative means overdue.
export function daysLeft(due: string, now: number): number {
  if (!isDate(due)) return 0
  const [y, m, d] = due.split("-").map(Number)
  const today = new Date(now)
  today.setHours(0, 0, 0, 0)
  return Math.round((new Date(y, m - 1, d).getTime() - today.getTime()) / 86_400_000)
}

export function dueLabel(due: string, now: number): string {
  const n = daysLeft(due, now)
  if (n === 0) return "due today"
  if (n === 1) return "due tomorrow"
  return n > 0 ? `${n} days left` : `${-n} ${n === -1 ? "day" : "days"} overdue`
}

export function progress(s: State): { done: number; total: number; percent: number } {
  const total = s.pieces.length
  const done = s.pieces.filter((p) => p.done).length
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
    const pieces = (Array.isArray(v.pieces) ? v.pieces : []).filter(
      (p): p is Piece =>
        !!p && typeof p.id === "string" && typeof p.text === "string" && typeof p.done === "boolean",
    )
    const t = v.timer as Timer | null
    const timer =
      t &&
      typeof t.minutes === "number" &&
      typeof t.endsAt === "number" &&
      pieces.some((p) => p.id === t.pieceId && !p.done)
        ? { pieceId: t.pieceId, minutes: t.minutes, endsAt: t.endsAt }
        : null
    return {
      project: str(v.project),
      due: isDate(str(v.due)) ? str(v.due) : "",
      deliverable: str(v.deliverable),
      pieces,
      planned: v.planned === true && pieces.length > 0,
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
