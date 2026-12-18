// What to remind the student of, and when. Pure: state and a clock in, a list of notifications out.
// The app only asks; these lines never tell the student what to do with the project. {piece} and
// {project} are filled with the student's own words. Native shells (Mac, iPhone) deliver the list.
import { planDays, type State } from "./state.ts"

export type Note = { id: number; at: number; title: string; body: string }

type Kind = "upcoming" | "today" | "evening" | "slipped" | "dueSoon" | "dueTomorrow" | "dueToday" | "overdue"

// Title and body pairs. Several per kind so reminders do not read the same every day.
const LINES: Record<Kind, [string, string][]> = {
  upcoming: [
    ["Tomorrow is a work day", "Your piece: {piece}"],
    ["One more step tomorrow", "You planned: {piece}. Get your space ready tonight."],
    ["Coming up tomorrow", "{piece}. You already have a plan for what could go wrong."],
    ["Heads up for tomorrow", "Tomorrow you finish: {piece}"],
    ["Tomorrow, one piece", "{piece}. Start the timer when you sit down."],
  ],
  today: [
    ["Today is a work day", "Your piece: {piece}"],
    ["First Step", "Today you said you would: {piece}"],
    ["Ready when you are", "Pick a timer and start on: {piece}"],
    ["One piece today", "{piece}. Five minutes counts."],
    ["Today's piece", "You planned this one. {piece}"],
  ],
  evening: [
    ["How did today go?", "Check in on: {piece}"],
    ["The day is almost over", "Did you finish: {piece}? Tell the app either way."],
    ["Check in", "No answer yet for today. Done or missed, both are fine to say."],
    ["Still open", "Today's piece is not checked in. It takes a few seconds."],
    ["Did it happen?", "{piece}. Say how it went and fix the plan if you need to."],
  ],
  slipped: [
    ["Yesterday slipped by", "No check-in for: {piece}. What got in the way?"],
    ["A day went unanswered", "{piece} is still open. Say what happened, then fix the plan."],
    ["Missed a day?", "That is allowed. Tell the app what got in the way of: {piece}"],
    ["Back to the plan", "Yesterday's piece is not checked in: {piece}"],
  ],
  dueSoon: [
    ["{project}: 3 days left", "How many of your pieces are done?"],
    ["Three days to go", "{project} is due soon. Look at your plan today."],
    ["{project} is getting close", "Three days left. Which piece is next?"],
  ],
  dueTomorrow: [
    ["{project} is due tomorrow", "What is still left to do?"],
    ["Due tomorrow", "{project}. Look at your plan tonight."],
    ["One day left", "{project} is due tomorrow. Is your plan still the right one?"],
  ],
  dueToday: [
    ["{project} is due today", "Is it ready to turn in?"],
    ["Due today", "{project}. Check what is left."],
    ["Today is the day", "{project} is due. Turn it in when it is done."],
  ],
  overdue: [
    ["{project} is overdue", "It is not turned in yet. What is left?"],
    ["Past the due date", "{project} is still open in First Step."],
    ["Not turned in", "{project} was due. What got in the way, and what is next?"],
  ],
}

// Local times of day, in hours.
const MORNING = 9
const EVENING_BEFORE = 18
const NIGHT = 20
const OVERDUE_NIGHT = 21

// Apple allows 64 pending local notifications per app.
const LIMIT = 60

const short = (s: string) => (s.trim().length > 80 ? `${s.trim().slice(0, 79)}...` : s.trim())

// Same input always picks the same line, so rescheduling does not reshuffle the wording.
const pick = (kind: Kind, seed: string) => {
  let h = 0
  for (const c of kind + seed) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return LINES[kind][h % LINES[kind].length]
}

const at = (iso: string, offsetDays: number, hour: number) => {
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d + offsetDays, hour).getTime()
}

export function notes(s: State, now: number): Note[] {
  const out: Omit<Note, "id">[] = []
  const add = (kind: Kind, seed: string, when: number, fill: { piece?: string; project?: string }) => {
    if (when <= now) return
    const [title, body] = pick(kind, seed)
    const text = (t: string) => t.replace("{piece}", fill.piece ?? "").replace("{project}", fill.project ?? "")
    out.push({ at: when, title: text(title), body: text(body) })
  }

  // A day only reminds while its piece is open: done, missed and paused pieces stay quiet.
  for (const d of planDays(s).filter((d) => d.result === null && !d.paused)) {
    const piece = short(d.piece)
    add("upcoming", d.date, at(d.date, -1, EVENING_BEFORE), { piece })
    add("today", d.date, at(d.date, 0, MORNING), { piece })
    add("evening", d.date, at(d.date, 0, NIGHT), { piece })
    add("slipped", d.date, at(d.date, 1, MORNING), { piece })
  }

  if (s.project.trim() && s.due && s.days.length && !s.turnedIn) {
    const project = short(s.project)
    add("dueSoon", s.due, at(s.due, -3, MORNING), { project })
    add("dueTomorrow", s.due, at(s.due, -1, EVENING_BEFORE), { project })
    add("dueToday", s.due, at(s.due, 0, MORNING), { project })
    add("overdue", s.due, at(s.due, 0, OVERDUE_NIGHT), { project })
    add("overdue", s.due + "+1", at(s.due, 1, MORNING), { project })
  }

  return out
    .sort((a, b) => a.at - b.at)
    .slice(0, LIMIT)
    .map((n, i) => ({ ...n, id: i + 1 }))
}
