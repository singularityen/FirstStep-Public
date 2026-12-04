// Workshop state: one plain object, saved to localStorage. No imports so node --test can run it directly.

export const AVATAR_STYLES = ["glances", "buddies", "critters", "bots", "blobs", "gummies", "mallows", "doodles"] as const

export type Persona = { name: string; need: string; style: number }
export type Sticky = { text: string; x: number; y: number }
export type TestBoard = { media: string | null; stickies: Sticky[] }

export type Workshop = {
  gate: boolean[] // persona needs, durable skills, special/effective/accessible
  personas: Persona[]
  smart: boolean[] // Specific, Measurable, Achievable, Relevant, Time-based
  prototypeLink: string
  prototypeNotes: string
  screenshot: string | null
  predictions: string[] // predict, evidence to collect, evidence that would change it
  tests: TestBoard[] // Test 1, Test 2
  reflections: string[] // went well, could have gone better, next steps
}

export const STORAGE_KEY = "firststep.workshop.v1"

const board = (): TestBoard => ({
  media: null,
  stickies: Array.from({ length: 6 }, () => ({ text: "", x: 0, y: 0 })),
})

export function initialState(): Workshop {
  return {
    gate: [false, false, false],
    // Labels from the FigJam board; teams rename them.
    personas: ["Iasonas", "Robert", "Peyton", "Name"].map((name, i) => ({ name, need: "", style: i })),
    smart: [false, false, false, false, false],
    prototypeLink: "",
    prototypeNotes: "",
    screenshot: null,
    predictions: ["", "", ""],
    tests: [board(), board()],
    reflections: ["", "", ""],
  }
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value.trim())
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

// Array.prototype.with is ES2023; the project targets ES2022.
export const setAt = <T,>(list: T[], i: number, value: T): T[] => list.map((x, j) => (j === i ? value : x))

const filled = (s: string) => s.trim().length > 0

export type SectionId = "gate" | "team" | "build" | "test" | "reflect"

// Every item a team can complete, grouped by section.
export function checklist(s: Workshop): Record<SectionId, boolean[]> {
  return {
    gate: s.gate,
    team: s.personas.map((p) => filled(p.name) && filled(p.need)),
    build: [...s.smart, isHttpUrl(s.prototypeLink) || s.screenshot !== null],
    test: [...s.predictions.map(filled), ...s.tests.flatMap((t) => t.stickies.map((k) => filled(k.text)))],
    reflect: s.reflections.map(filled),
  }
}

export function progress(s: Workshop): { done: number; total: number; sections: Record<SectionId, number> } {
  const list = checklist(s)
  let done = 0
  let total = 0
  const sections = {} as Record<SectionId, number>
  for (const [id, items] of Object.entries(list) as [SectionId, boolean[]][]) {
    const d = items.filter(Boolean).length
    done += d
    total += items.length
    sections[id] = items.length ? d / items.length : 0
  }
  return { done, total, sections }
}

type StorageLike = Pick<Storage, "getItem" | "setItem">

// Merge saved data over defaults so older or partial saves still load.
export function load(storage: StorageLike | undefined): Workshop {
  const base = initialState()
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<Workshop>
    if (!saved || typeof saved !== "object") return base

    // Validate top-level types to prevent crashes from stale data
    const result = { ...base }
    for (const key in saved) {
      const k = key as keyof Workshop
      if (k in base && typeof saved[k] === typeof base[k]) {
        // @ts-expect-error simple type check suffices for flat workshop state
        result[k] = saved[k]
      }
    }
    return result
  } catch {
    return base
  }
}

// Returns false when the browser refuses (private mode, quota full).
export function save(storage: StorageLike | undefined, s: Workshop): boolean {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(s))
    return true
  } catch {
    return false
  }
}
