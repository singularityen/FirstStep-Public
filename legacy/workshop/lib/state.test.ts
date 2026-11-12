import { test } from "node:test"
import assert from "node:assert/strict"
import { initialState, isHttpUrl, load, progress, save, STORAGE_KEY } from "./state.ts"

function memory() {
  const data = new Map<string, string>()
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  }
}

test("fresh workshop starts at zero of 31", () => {
  const p = progress(initialState())
  assert.equal(p.done, 0)
  assert.equal(p.total, 31)
})

test("section progress counts filled items", () => {
  const s = initialState()
  s.gate = [true, true, false]
  s.smart = [true, true, true, true, true]
  s.prototypeLink = "https://example.com/proto"
  const p = progress(s)
  assert.equal(p.sections.gate, 2 / 3)
  assert.equal(p.sections.build, 1)
  assert.equal(p.done, 8)
})

test("whitespace does not count as an answer", () => {
  const s = initialState()
  s.reflections = ["  ", "ok", ""]
  assert.equal(progress(s).sections.reflect, 1 / 3)
})

test("only http and https links are accepted", () => {
  assert.equal(isHttpUrl("https://figma.com/x"), true)
  assert.equal(isHttpUrl("javascript:alert(1)"), false)
  assert.equal(isHttpUrl("not a url"), false)
})

test("load survives corrupt or missing data and round-trips saves", () => {
  const store = memory()
  assert.deepEqual(load(store), initialState())
  store.setItem(STORAGE_KEY, "{broken")
  assert.deepEqual(load(store), initialState())
  const s = initialState()
  s.predictions[0] = "They will tap the big button"
  assert.equal(save(store, s), true)
  assert.equal(load(store).predictions[0], "They will tap the big button")
  assert.deepEqual(load(undefined), initialState())
})

test("load ignores keys with wrong types", () => {
  const store = memory()
  // gate should be boolean[], not a string
  store.setItem(STORAGE_KEY, JSON.stringify({ gate: "corrupt" }))
  const loaded = load(store)
  assert.deepEqual(loaded.gate, initialState().gate)
})

test("save reports failure instead of throwing", () => {
  const full = { getItem: () => null, setItem: () => { throw new Error("QuotaExceeded") } }
  assert.equal(save(full, initialState()), false)
})
