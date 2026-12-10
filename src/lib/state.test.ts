import assert from "node:assert/strict"
import { test } from "node:test"
import {
  STORAGE_KEY,
  begin,
  canMap,
  mapDays,
  canPlan,
  checkIn,
  daysLeft,
  initialState,
  isoDay,
  load,
  pending,
  progress,
  save,
  setDay,
  step,
  turnIn,
  workDays,
  addMinutes,
  clock,
  finishPiece,
  remainingMs,
  shrinkPiece,
  startTimer,
  stopTimer,
  stopDistracted,
  openPieces,
  pause,
  resume,
  type State,
} from "./state.ts"

const NOW = new Date(2026, 10, 20, 12).getTime() // Fri 20 Nov 2026, noon
const DAY = 86_400_000
const started = (): State => begin(initialState(), "  Essay ", "2026-11-24", NOW)

test("work days run from today to the day before it is due", () => {
  assert.deepEqual(workDays("2026-11-24", NOW), ["2026-11-20", "2026-11-21", "2026-11-22", "2026-11-23"])
  assert.deepEqual(workDays("2026-11-20", NOW), ["2026-11-20"])
  assert.deepEqual(workDays("2026-11-19", NOW), [])
  assert.deepEqual(workDays("2026-12-01", NOW).at(-1), "2026-11-30") // crosses the month
})

test("the whole loop: map days, plan safe ones, check in, miss, fix, turn in", () => {
  const today = isoDay(NOW)
  let s = initialState()
  assert.equal(step(s), "setup")
  s = started()
  assert.equal(s.project, "Essay")
  assert.equal(step(s), "days")

  // Mark the days. At least one has to be safe; the ones left unmarked become not safe.
  s = setDay(s, "2026-11-20", { going: "Practice", distraction: "Team dinner", safe: false })
  s = setDay(s, "2026-11-22", { going: "Party", distraction: "Friends" })
  assert.equal(canMap(s, today), false)
  assert.equal(mapDays(s, today), s)
  s = setDay(s, "2026-11-21", { going: "Nothing", safe: true })
  s = setDay(s, "2026-11-23", { safe: true })
  assert.equal(canMap(s, today), true)
  s = mapDays(s, today)
  assert.equal(s.mapped, true)
  assert.deepEqual(s.days.map((d) => d.safe), [false, true, false, true])
  assert.equal(step(s), "plan")

  // Plan needs a piece on a safe day, what could go wrong with each piece and what they'd do, and a pre-mortem.
  s = setDay(s, "2026-11-21", { piece: "Outline" })
  assert.equal(canPlan(s, today), false)
  s = setDay(s, "2026-11-21", { risk: "Friends text me", response: "Phone in the other room" })
  assert.equal(canPlan(s, today), false)
  s = { ...s, premortem: "Left it all to Monday", prevent: "Outline on Saturday morning" }
  assert.equal(canPlan(s, today), true)
  s = setDay(s, "2026-11-23", { piece: "Draft" })
  assert.equal(canPlan(s, today), false) // the new piece has no obstacle yet
  s = setDay(s, "2026-11-23", { risk: "Too tired after school", response: "Start at 4, before dinner" })
  s = { ...s, planned: true }
  assert.equal(step(s), "test")
  assert.deepEqual(pending(s, today), [])

  // Saturday: the outline did not happen.
  const sat = isoDay(NOW + DAY)
  assert.deepEqual(pending(s, sat).map((d) => d.date), ["2026-11-21"])
  assert.equal(checkIn(s, "2026-11-21", false, "  "), s) // a miss needs a reason
  s = checkIn(s, "2026-11-21", false, "Got invited out")
  assert.equal(s.days[1].blocker, "Got invited out")
  assert.equal(step(s), "plan") // back to fixing it

  // Fix: Sunday becomes safe after all and takes the outline.
  s = setDay(s, "2026-11-22", { safe: true, piece: "Outline", risk: "Sleeping in", response: "Alarm at 10" })
  s = { ...s, planned: true }
  s = checkIn(s, "2026-11-22", true)
  s = checkIn(s, "2026-11-23", true)
  assert.deepEqual(progress(s), { done: 2, total: 3, percent: 67 })

  s = turnIn(s, NOW + 3 * DAY)
  assert.equal(s.turnedIn, "2026-11-23")
  assert.equal(step(s), "done")
})

test("days left", () => {
  assert.equal(daysLeft("2026-11-20", NOW), 0)
  assert.equal(daysLeft("2026-11-23", NOW), 3)
  assert.equal(daysLeft("2026-11-18", NOW), -2)
})

test("load survives junk in storage and round-trips good data", () => {
  const box = new Map<string, string>()
  const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }
  assert.deepEqual(load(undefined), initialState())
  box.set(STORAGE_KEY, "{not json")
  assert.deepEqual(load(storage), initialState())
  box.set(STORAGE_KEY, JSON.stringify({ project: 7, due: "soon", days: [{ date: 1 }, null], planned: true }))
  assert.deepEqual(load(storage), initialState())

  const junkDay = { project: "Essay", due: "2026-11-24", days: [{ date: "2026-11-20", safe: "yes", result: "maybe" }, { going: "x" }], planned: true }
  box.set(STORAGE_KEY, JSON.stringify(junkDay))
  const j = load(storage)
  assert.equal(j.days.length, 1)
  assert.equal(j.days[0].safe, null)
  assert.equal(j.days[0].result, null)
  assert.equal(j.planned, false) // cannot be testing a plan that was never mapped

  const s = { ...setDay(started(), "2026-11-21", { safe: true, piece: "Outline" }), mapped: true, planned: true, premortem: "Ran out of time", prevent: "Start Saturday" }
  assert.equal(save(storage, s), true)
  assert.deepEqual(load(storage), s)
  assert.equal(save({ getItem: () => null, setItem: () => { throw new Error("full") } }, s), false)
})

test("the clock runs on a planned day that has come, and finishing it checks the day in", () => {
  const today = isoDay(NOW)
  let s = setDay(started(), today, { safe: true, piece: "Outline", risk: "Practice runs late", response: "Do it at lunch" })
  for (const d of s.days.slice(1)) s = setDay(s, d.date, { safe: false })
  s = { ...s, mapped: true, premortem: "Left it all for Monday", prevent: "Outline today", planned: true }

  assert.equal(startTimer(s, "2026-11-21", 10, NOW), s) // not a planned piece
  s = startTimer(s, today, 10, NOW)
  assert.deepEqual(s.timer, { date: today, minutes: 10, endsAt: NOW + 10 * 60_000 })
  assert.equal(clock(remainingMs(s.timer!, NOW + 61_000)), "8:59")

  const late = addMinutes(s, 5, NOW + 20 * 60_000) // ran out ten minutes ago
  assert.equal(late.timer!.endsAt, NOW + 25 * 60_000)

  const small = shrinkPiece(s, " Thesis line ", 5, NOW)
  assert.equal(small.days[0].piece, "Thesis line")
  assert.equal(small.timer!.endsAt, NOW + 5 * 60_000)

  const done = finishPiece(s)
  assert.equal(done.timer, null)
  assert.equal(done.days[0].result, "done")
  assert.equal(startTimer(done, today, 10, NOW), done) // already checked in

  assert.equal(checkIn(s, today, false, "Phone").timer, null)
  assert.equal(stopTimer(s).timer, null)
})

test("a saved clock survives a reload only while its day is still open", () => {
  const today = isoDay(NOW)
  let s = setDay(started(), today, { safe: true, piece: "Outline", risk: "r", response: "x" })
  s = startTimer({ ...s, mapped: true, planned: true }, today, 15, NOW)
  const mem = new Map<string, string>()
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }
  save(storage, s)
  assert.deepEqual(load(storage).timer, s.timer)
  save(storage, { ...s, days: s.days.map((d) => ({ ...d, result: "done" as const })) })
  assert.equal(load(storage).timer, null)
  mem.set(STORAGE_KEY, JSON.stringify({ ...s, timer: { date: today, minutes: "ten", endsAt: 0 } }))
  assert.equal(load(storage).timer, null)
})

test("a piece can be paused with a reason, skipped for another, and resumed", () => {
  const [d0, d1] = [isoDay(NOW), isoDay(NOW + DAY)]
  let s = started()
  s = setDay(setDay(s, d0, { safe: true, piece: "Interview Gran", risk: "r", response: "x" }), d1, { safe: true, piece: "Outline", risk: "r", response: "x" })
  s = startTimer({ ...s, mapped: true, planned: true }, d0, 10, NOW)

  assert.equal(pause(s, d0, "  "), s) // needs a reason
  s = pause(s, d0, " Waiting for Gran to call back ")
  assert.equal(s.days[0].paused, "Waiting for Gran to call back")
  assert.equal(s.timer, null) // the clock on it stops
  assert.deepEqual(pending(s, d0), []) // no check-in while paused
  assert.deepEqual(openPieces(s).map((d) => d.date), [d1])
  assert.equal(startTimer(s, d0, 10, NOW), s)

  const ahead = startTimer(s, d1, 10, NOW) // begin another step instead
  assert.equal(ahead.timer!.date, d1)
  assert.equal(finishPiece(ahead).days[1].result, "done")

  s = resume(s, d0)
  assert.equal(s.days[0].paused, "")
  assert.deepEqual(pending(s, d0).map((d) => d.date), [d0])

  const mem = new Map<string, string>()
  const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) }
  save(storage, pause(s, d0, "Library closed"))
  assert.equal(load(storage).days[0].paused, "Library closed")
})

test("stopping after a distraction is a miss with a pre-mortem on that piece", () => {
  const d0 = isoDay(NOW)
  let s = setDay(started(), d0, { safe: true, piece: "Interview Gran", risk: "r", response: "x" })
  s = startTimer({ ...s, mapped: true, planned: true }, d0, 10, NOW)
  assert.equal(stopDistracted(s, d0, "My phone", " ", "x"), s) // needs both answers
  assert.equal(stopDistracted(s, d0, " ", "a", "b"), s) // and what pulled them away
  s = stopDistracted(s, d0, "My phone", " Group chat ", " Phone in the kitchen ")
  assert.deepEqual([s.days[0].result, s.days[0].blocker, s.days[0].again, s.days[0].againDo], ["missed", "My phone", "Group chat", "Phone in the kitchen"])
  assert.equal(s.timer, null)
  assert.equal(step(s), "plan")
  const mem = new Map<string, string>()
  save({ getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) }, s)
  assert.equal(load({ getItem: (k) => mem.get(k) ?? null, setItem: () => {} }).days[0].againDo, "Phone in the kitchen")
})
