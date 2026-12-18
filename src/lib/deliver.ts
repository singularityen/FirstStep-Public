// Hands the reminder list to the Mac app window (mac/FirstStep.swift). Does nothing in a browser.
import type { Note } from "./notify.ts"

type Mac = { webkit?: { messageHandlers?: { notify?: { postMessage(m: unknown): void } } } }

let last = ""

export function deliver(list: Note[]) {
  const mac = (window as unknown as Mac).webkit?.messageHandlers?.notify
  const sig = JSON.stringify(list)
  // The state changes on every keystroke; only send when the list itself changed.
  if (!mac || sig === last) return
  last = sig
  mac.postMessage({ notes: list })
}
