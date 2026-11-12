import assert from "node:assert/strict"
import { test } from "node:test"
import {
  STORAGE_KEY,
  addMinutes,
  addPiece,
  clock,
  daysLeft,
  finishPiece,
  initialState,
  load,
  progress,
  removePiece,
  save,
  shrinkPiece,
  startTimer,
  step,
  type State,
} from "./state.ts"

const ready = (): State => ({ ...initialState(), project: "Essay", due: "2026-12-01", deliverable: "5 pages" })
const NOW = 1_000_000

test("the whole loop: break down, pick, time, finish, repeat until done", () => {
  let s = initialState()
  assert.equal(step(s), "setup")
  s = ready()
  assert.equal(step(s), "breakdown")

  s = addPiece(addPiece(addPiece(s, "  Open the doc "), "   "), "Write a title")
  assert.deepEqual(s.pieces.map((p) => p.text), ["Open the doc", "Write a title"])
  s = { ...s, planned: true }
  assert.equal(step(s), "pick")

  s = startTimer(s, s.pieces[0].id, 10, NOW)
  assert.equal(step(s), "focus")
  assert.equal(s.timer?.endsAt, NOW + 600_000)
  s = finishPiece(s)
  assert.equal(step(s), "pick")
  assert.deepEqual(progress(s), { done: 1, total: 2, percent: 50 })

  s = finishPiece(startTimer(s, s.pieces[1].id, 5, NOW))
  assert.equal(step(s), "done")
})

test("a finished piece cannot be timed again", () => {
  let s = finishPiece(startTimer(addPiece(ready(), "One"), "nope", 5, NOW))
  assert.equal(s.timer, null)
  s = addPiece(ready(), "One")
  s = finishPiece(startTimer(s, s.pieces[0].id, 5, NOW))
  assert.equal(startTimer(s, s.pieces[0].id, 5, NOW).timer, null)
})

test("time ran out: add five minutes from now, or shrink the piece", () => {
  let s = addPiece(ready(), "Write the intro")
  s = startTimer(s, s.pieces[0].id, 5, NOW)
  const late = NOW + 900_000
  assert.equal(addMinutes(s, 5, late).timer?.endsAt, late + 300_000)
  assert.equal(addMinutes(s, 5, NOW).timer?.endsAt, NOW + 600_000)

  const small = shrinkPiece(s, "Write one sentence", 5, late)
  assert.deepEqual(small.pieces.map((p) => p.text), ["Write one sentence", "Write the intro"])
  assert.equal(small.timer?.pieceId, small.pieces[0].id)
  assert.equal(shrinkPiece(s, "  ", 5, late), s)
})

test("removing the timed piece stops the clock", () => {
  let s = addPiece(ready(), "One")
  s = startTimer({ ...s, planned: true }, s.pieces[0].id, 5, NOW)
  s = removePiece(s, s.pieces[0].id)
  assert.equal(s.timer, null)
  assert.equal(step(s), "breakdown")
})

test("clock and days left", () => {
  assert.equal(clock(600_000), "10:00")
  assert.equal(clock(59_001), "1:00")
  assert.equal(clock(0), "0:00")
  const noon = new Date(2026, 10, 12, 12).getTime()
  assert.equal(daysLeft("2026-11-12", noon), 0)
  assert.equal(daysLeft("2026-11-15", noon), 3)
  assert.equal(daysLeft("2026-11-10", noon), -2)
})

test("load survives junk in storage and round-trips good data", () => {
  const box = new Map<string, string>()
  const storage = { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v) }
  assert.deepEqual(load(undefined), initialState())
  box.set(STORAGE_KEY, "{not json")
  assert.deepEqual(load(storage), initialState())
  box.set(STORAGE_KEY, JSON.stringify({ project: 7, due: "soon", pieces: [{ id: 1 }, null], timer: { pieceId: "x" }, planned: true }))
  assert.deepEqual(load(storage), initialState())

  let s = addPiece(ready(), "One")
  s = startTimer({ ...s, planned: true }, s.pieces[0].id, 15, NOW)
  assert.equal(save(storage, s), true)
  assert.deepEqual(load(storage), s)
  assert.equal(save({ getItem: () => null, setItem: () => { throw new Error("full") } }, s), false)
})
