// Schedules the reminder list as iPhone local notifications. Does nothing in a browser.
import { Capacitor } from "@capacitor/core"
import { LocalNotifications } from "@capacitor/local-notifications"
import type { Note } from "./notify.ts"

let last = ""
// Calls run one after another so a quick second change cannot interleave with the first.
let queue: Promise<unknown> = Promise.resolve()

export function deliver(list: Note[]) {
  if (!Capacitor.isNativePlatform()) return
  const sig = JSON.stringify(list)
  // The state changes on every keystroke; only act when the list itself changed.
  if (sig === last) return
  last = sig
  queue = queue
    .then(async () => {
      // Shows the system Allow / Don't Allow dialog the first time, even before there is a plan.
      const perm = await LocalNotifications.requestPermissions()
      const pending = await LocalNotifications.getPending()
      if (pending.notifications.length) await LocalNotifications.cancel(pending)
      if (perm.display !== "granted" || !list.length) return
      await LocalNotifications.schedule({ notifications: list.map((n) => ({ id: n.id, title: n.title, body: n.body, schedule: { at: new Date(n.at) } })) })
    })
    .catch(() => {})
}
