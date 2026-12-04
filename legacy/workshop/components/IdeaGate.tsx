import { AnimatePresence, motion } from "motion/react"
import { ArrowRight, OctagonX, PartyPopper } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { setAt } from "@/lib/state"

const CRITERIA = [
  "It meets the needs of your personas.",
  "It uses experiences from the development guide to support durable skills.",
  "It feels special, effective and accessible.",
]

type Props = { value: boolean[]; onChange: (value: boolean[]) => void }

export function IdeaGate({ value, onChange }: Props) {
  const left = value.filter((v) => !v).length
  const yes = left === 0

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <ul className="reveal space-y-3">
        {CRITERIA.map((text, i) => (
          <li key={text}>
            <label className="flex cursor-pointer items-start gap-4 rounded-xl border bg-card p-5 transition-colors hover:border-primary/50 has-[[data-state=checked]]:border-primary/60 has-[[data-state=checked]]:bg-primary/5">
              <Checkbox
                checked={value[i]}
                onCheckedChange={(v) => onChange(setAt(value, i, v === true))}
                className="mt-0.5"
              />
              <span className="text-pretty">{text}</span>
            </label>
          </li>
        ))}
      </ul>

      <div aria-live="polite" className="reveal relative min-h-64">
        <AnimatePresence mode="wait" initial={false}>
          {yes ? (
            <motion.div
              key="yes"
              initial={{ opacity: 0, scale: 0.9, rotate: -2 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ type: "spring", bounce: 0.45, duration: 0.6 }}
              className="flex h-full flex-col justify-between gap-6 rounded-2xl bg-primary p-8 text-primary-foreground"
            >
              <div>
                <PartyPopper className="mb-4 size-8" aria-hidden />
                <p className="text-3xl font-semibold tracking-tight">Yes!</p>
                <p className="mt-2 text-lg text-pretty">Hooray! Your team can begin building your interactive prototype.</p>
              </div>
              <Button asChild variant="secondary" className="self-start rounded-full">
                <a href="#build">
                  Go to build <ArrowRight />
                </a>
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key="no"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ type: "spring", bounce: 0.2, duration: 0.5 }}
              className="flex h-full flex-col justify-between gap-6 rounded-2xl border border-dashed p-8"
            >
              <div>
                <OctagonX className="mb-4 size-8 text-ember" aria-hidden />
                <p className="text-3xl font-semibold tracking-tight">No, not yet</p>
                <p className="mt-2 text-lg text-pretty text-muted-foreground">
                  Your team needs to iterate or revise your first prototype.
                </p>
              </div>
              <p className="text-sm text-muted-foreground tabular-nums">{left} of 3 still to go</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
