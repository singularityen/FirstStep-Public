// Reminders in the browser. A closed page cannot run timers, so these only fire while the tab stays
// open; the Mac and iPhone apps schedule with the system and also work when closed.
import type { Note } from "./notify.ts"

let last = ""
let timers: number[] = []
let listening = false

// Browsers only show their Allow / Block dialog after a click or key press.
const ask = () => {
  if (Notification.permission === "default") void Notification.requestPermission()
}

export function deliver(list: Note[]) {
  if (typeof Notification === "undefined") return
  if (!listening) {
    listening = true
    addEventListener("pointerdown", ask, { once: true })
    addEventListener("keydown", ask, { once: true })
  }
  const sig = JSON.stringify(list)
  // The state changes on every keystroke; only reschedule when the list itself changed.
  if (sig === last) return
  last = sig
  timers.forEach(clearTimeout)
  // setTimeout cannot wait longer than about 24 days; the list is rebuilt on every visit anyway.
  timers = list
    .filter((n) => n.at - Date.now() < 2 ** 31 - 1)
    .map((n) =>
      window.setTimeout(() => {
        // Checked when it fires, so allowing the dialog later still counts.
        if (Notification.permission === "granted") new Notification(n.title, { body: n.body, tag: `firststep-${n.id}`, icon: "/favicon.png" })
      }, Math.max(0, n.at - Date.now())),
    )
}
