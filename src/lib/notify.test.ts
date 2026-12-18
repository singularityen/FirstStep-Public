import assert from "node:assert/strict"
import { test } from "node:test"
import { notes } from "./notify.ts"
import { checkIn, initialState, pause, setDay, type State } from "./state.ts"

const at = (y: number, m: number, d: number, h = 0) => new Date(y, m - 1, d, h).getTime()

// A project due 12 Jan with a planned piece on the 10th and 11th, planned on the 8th.
function planned(): State {
  let s: State = { ...initialState(), project: "Essay", due: "2027-01-12", mapped: true, planned: true }
  s = { ...s, days: ["2027-01-10", "2027-01-11"].map((date) => ({ date, going: "", distraction: "", safe: true, piece: "", risk: "", response: "", result: null, blocker: "", again: "", againDo: "", paused: "" })) }
  s = setDay(s, "2027-01-10", { piece: "Write the intro" })
  return setDay(s, "2027-01-11", { piece: "Find two sources" })
}

const now = at(2027, 1, 8, 12)

test("a planned day reminds the evening before, that morning, that night and the morning after", () => {
  const times = notes(planned(), now).map((n) => n.at)
  for (const t of [at(2027, 1, 9, 18), at(2027, 1, 10, 9), at(2027, 1, 10, 20), at(2027, 1, 11, 9)]) assert.ok(times.includes(t), new Date(t).toString())
  // and a done day drops all four of its own (the 10th's evening-before slot is shared with nobody)
  const done = notes(checkIn(planned(), "2027-01-10", true), now).map((n) => n.at)
  assert.ok(!done.includes(at(2027, 1, 10, 20)))
})

test("the student's own words are used and every placeholder is filled", () => {
  const all = notes(planned(), now)
  assert.ok(all.length > 0)
  assert.ok(all.every((n) => !n.title.includes("{") && !n.body.includes("{")))
  assert.ok(all.some((n) => n.body.includes("Find two sources")))
  assert.ok(all.some((n) => n.title.includes("Essay") || n.body.includes("Essay")))
})

test("done, missed and paused days stay quiet", () => {
  const done = checkIn(planned(), "2027-01-10", true)
  assert.ok(!notes(done, now).some((n) => n.body.includes("Write the intro")))
  const paused = pause(planned(), "2027-01-10", "waiting on a book")
  assert.ok(!notes(paused, now).some((n) => n.body.includes("Write the intro")))
})

test("nothing is scheduled in the past, and the list is in time order with unique ids", () => {
  const all = notes(planned(), at(2027, 1, 10, 10))
  assert.ok(all.every((n) => n.at > at(2027, 1, 10, 10)))
  assert.deepEqual(all.map((n) => n.at), [...all.map((n) => n.at)].sort((a, b) => a - b))
  assert.equal(new Set(all.map((n) => n.id)).size, all.length)
})

test("due date reminders stop once it is turned in", () => {
  const due = notes(planned(), now).filter((n) => n.title.includes("Essay") || n.body.includes("Essay"))
  assert.equal(due.length, 5)
  assert.equal(notes({ ...planned(), turnedIn: "2027-01-11" }, now).filter((n) => n.title.includes("Essay") || n.body.includes("Essay")).length, 0)
})

test("the same input picks the same lines, and different days vary", () => {
  assert.deepEqual(notes(planned(), now), notes(planned(), now))
  const titles = new Set(notes(planned(), now).map((n) => n.title))
  assert.ok(titles.size > 5)
})

test("no project and no plan means no reminders", () => {
  assert.deepEqual(notes(initialState(), now), [])
})
